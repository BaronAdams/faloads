import ranges from "./arial-coverage.json";
export const arialSupports = (text: string) =>
  Array.from(text).every(
    (c) =>
      /[\s\u200b]/.test(c) ||
      ranges.some(([a, b]) => c.codePointAt(0)! >= a && c.codePointAt(0)! <= b),
  );
// PDF-only typography. UI fonts and numerical models are deliberately independent.
export type TextRun = { text: string; script?: "sub" | "sup" };
export type Typography =
  { kind: "arial"; runs: TextRun[] } | { kind: "latex"; latex: string };
const indices: Record<string, [string, string]> = {
  "VRd,max": ["V", "Rd,max"],
  "VRd,c": ["V", "Rd,c"],
  "As,min": ["A", "s,min"],
  "As,max": ["A", "s,max"],
  M0Ed: ["M", "0Ed"],
  "l0,min": ["l", "0,min"],
  fck: ["f", "ck"],
  fyk: ["f", "yk"],
  fcd: ["f", "cd"],
  fyd: ["f", "yd"],
  fctm: ["f", "ctm"],
  fctd: ["f", "ctd"],
  Ecm: ["E", "cm"],
  MEd: ["M", "Ed"],
  MRd: ["M", "Rd"],
  NEd: ["N", "Ed"],
  NELS: ["N", "ELS"],
  NELU: ["N", "ELU"],
  NRd: ["N", "Rd"],
  VEd: ["V", "Ed"],
  VRdc: ["V", "Rd,c"],
  VRdmax: ["V", "Rd,max"],
  As: ["A", "s"],
  As1: ["A", "s1"],
  As2: ["A", "s2"],
  cnom: ["c", "nom"],
  leff: ["l", "eff"],
  lbd: ["l", "bd"],
  l0: ["l", "0"],
  a1: ["a", "1"],
};
const greek: Record<string, string> = {
  α: "alpha",
  β: "beta",
  γ: "gamma",
  δ: "delta",
  ε: "varepsilon",
  ζ: "zeta",
  η: "eta",
  θ: "theta",
  ι: "iota",
  κ: "kappa",
  λ: "lambda",
  μ: "mu",
  ν: "nu",
  ξ: "xi",
  π: "pi",
  ρ: "rho",
  σ: "sigma",
  τ: "tau",
  υ: "upsilon",
  φ: "phi",
  χ: "chi",
  ψ: "psi",
  ω: "omega",
  Γ: "Gamma",
  Δ: "Delta",
  Θ: "Theta",
  Λ: "Lambda",
  Ξ: "Xi",
  Π: "Pi",
  Σ: "Sigma",
  Φ: "Phi",
  Ψ: "Psi",
  Ω: "Omega",
  ϕ: "varphi",
  ϑ: "vartheta",
  ϵ: "epsilon",
  ϱ: "varrho",
  ς: "varsigma",
  µ: "mu",
};
const scripts: Record<string, [string, "sub" | "sup"]> = {};
Array.from("₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎").forEach(
  (c, i) => (scripts[c] = ["0123456789+-=()"[i], "sub"]),
);
Array.from("⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾").forEach(
  (c, i) => (scripts[c] = ["0123456789+-=()"[i], "sup"]),
);
Object.assign(scripts, {
  ₓ: ["x", "sub"],
  ᵧ: ["y", "sub"],
  ₙ: ["n", "sub"],
  ₘ: ["m", "sub"],
  ₛ: ["s", "sub"],
  ₜ: ["t", "sub"],
  ₐ: ["a", "sub"],
  ₑ: ["e", "sub"],
  ₒ: ["o", "sub"],
  ⁿ: ["n", "sup"],
});
const known = Object.keys(indices)
  .sort((a, b) => b.length - a.length)
  .join("|");
const tokens = new RegExp(
  `\\b(?:${known})\\b|[${Object.keys(greek).join("")}](?:[a-z]{1,3})?|[${Object.keys(scripts).join("")}]|[_^]\\{[^{}]+\\}|[_^][A-Za-z0-9]+`,
  "gu",
);
const units = /\b(?:kN|MN|N|mm|cm|m|MPa|GPa|Pa|kPa|rad|mrad|kg|t|deg)\b/g;
export function textRuns(text: string): TextRun[] {
  const out: TextRun[] = [];
  let start = 0;
  const add = (text: string, script?: "sub" | "sup") => {
    if (!text) return;
    const last = out.at(-1);
    if (last && last.script === script) last.text += text;
    else out.push({ text, ...(script ? { script } : {}) });
  };
  for (const match of text.matchAll(tokens)) {
    add(text.slice(start, match.index));
    const token = match[0];
    if (indices[token]) {
      add(indices[token][0]);
      add(indices[token][1], "sub");
    } else if (scripts[token]) add(...scripts[token]);
    else if (token[0] === "_" || token[0] === "^")
      add(
        token.slice(1).replace(/[{}]/g, ""),
        token[0] === "_" ? "sub" : "sup",
      );
    else {
      add(token[0]);
      if (token.length > 1) add(token.slice(1), "sub");
    }
    start = match.index! + token.length;
  }
  add(text.slice(start));
  return out;
}
export function escapeTextTex(text: string) {
  return text.replace(
    /[\\{}%$#&_~^]/g,
    (c) =>
      ({
        "\\": "\\textbackslash{}",
        "~": "\\textasciitilde{}",
        "^": "\\textasciicircum{}",
      })[c] ?? "\\" + c,
  );
}
function latexPlain(text: string) {
  let value = "";
  let word = "";
  const flush = () => {
    if (word) {
      value += /^[A-Za-z]$/.test(word.trim())
        ? word.trim()
        : `\\text{${escapeTextTex(word)}}`;
      word = "";
    }
  };
  for (const c of text) {
    if (greek[c]) {
      flush();
      value += "\\" + greek[c] + " ";
    } else if (/[\p{L}\s]/u.test(c)) word += c;
    else {
      flush();
      value +=
        {
          "≤": "\\leq ",
          "≥": "\\geq ",
          "≠": "\\ne ",
          "≈": "\\approx ",
          "±": "\\pm ",
          "×": "\\times ",
          "·": "\\cdot ",
          "−": "-",
          "→": "\\to ",
          "∞": "\\infty ",
          "∑": "\\sum ",
          "∫": "\\int ",
          "√": "\\surd ",
          ℝ: "\\mathbb{R}",
        }[c] ?? escapeTextTex(c);
    }
  }
  flush();
  return value;
}
export function runsLatex(runs: TextRun[]): string {
  return runs
    .map((r) =>
      r.script
        ? `${r.script === "sub" ? "_" : "^"}{${latexPlain(r.text)}}`
        : latexPlain(r.text),
    )
    .join("");
}
export function typography(
  text: string,
  options: { latex?: string; supports?: (text: string) => boolean } = {},
): Typography {
  // Simple TeX (\lambda, \varphi, \mathrm...) and delimited fragments must
  // reach MathJax too, not be escaped and printed as ordinary Arial text.
  const fragments = /\$([^$\n]+)\$|\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
  const matches = [...text.matchAll(fragments)];
  if (matches.length && !options.latex) {
    let start = 0,
      latex = "";
    for (const match of matches) {
      latex += runsLatex(textRuns(text.slice(start, match.index)));
      latex += `{${match[1] ?? match[2] ?? match[3]}}`;
      start = match.index! + match[0].length;
    }
    return {
      kind: "latex",
      latex: latex + runsLatex(textRuns(text.slice(start))),
    };
  }
  const runs = textRuns(text);
  const math =
    /[α-ωΑ-Ω₀-₉⁰¹²³⁴-⁹_^=<>≤≥≠≈±√∫∑∞ℝ]/u.test(text) ||
    Object.keys(greek).some((letter) => text.includes(letter)) ||
    runs.some((r) => r.script);
  // Ordinary words distinguish prose/mixed labels from standalone mathematical notation.
  const ordinary =
    text
      .replace(tokens, "")
      .replace(units, "")
      .replace(/[α-ωΑ-Ω]/g, "")
      .match(/[A-Za-zÀ-ÿ]{2,}/g)
      ?.filter((w) => !["HA", "ELU", "ELS"].includes(w.toUpperCase())) ?? [];
  const designation =
    /\bHA\s*\d/i.test(text) || /^(ELU|ELS|G|Q)$/.test(text.trim());
  const texCommand =
    /\\(?:alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega|frac|sqrt|sum|int|begin|dfrac|tfrac|overline|bar|hat|mathrm|mathcal|text|times|cdot|leq?|geq?|max|min|quad|qquad)(?![A-Za-z])/;
  const advanced = texCommand.test(text) || /[√∫∑]/.test(text);
  const covered = runs.every((r) =>
    (options.supports ?? arialSupports)(r.text),
  );
  // Retain explicit TeX, including commands, instead of printing its source.
  if (advanced && /\\[A-Za-z]+/.test(text) && !options.latex) {
    const at = text.search(/\\[A-Za-z]+/);
    return {
      kind: "latex",
      latex: runsLatex(textRuns(text.slice(0, at))) + text.slice(at),
    };
  }
  if ((math && !ordinary.length && !designation) || advanced || !covered)
    return {
      kind: "latex",
      latex: options.latex?.replace(/^\$|\$$/g, "") ?? runsLatex(runs),
    };
  // A supplied mathematical alternative is used only for a standalone expression;
  // prose combined with simple, correctly positioned scripts stays entirely Arial.
  if (
    options.latex &&
    /^\$[\s\S]*\$$/.test(options.latex) &&
    !ordinary.length &&
    !designation
  )
    return { kind: "latex", latex: options.latex.slice(1, -1) };
  return { kind: "arial", runs };
}
