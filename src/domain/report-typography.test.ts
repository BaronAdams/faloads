import { describe, it, expect } from "vitest";
import { typography, textRuns } from "./report-typography";
import { pdfText, latexSvg } from "@/lib/report-pdf";
describe("PDF typography", () => {
  it("keeps ordinary and mixed labels entirely Arial with proper scripts", () => {
    for (const s of [
      "Poteau — plan de ferraillage",
      "Résistance fck = 25 MPa",
      "Section As = 12,5 cm²",
      "Cadre HA8 · cnom 25",
      "Flèche δ = 3 mm",
    ])
      expect(typography(s).kind).toBe("arial");
    expect(textRuns("Section As = 12,5 cm²")).toEqual([
      { text: "Section A" },
      { text: "s", script: "sub" },
      { text: " = 12,5 cm" },
      { text: "2", script: "sup" },
    ]);
    expect(JSON.stringify(pdfText("Résistance fck = 25 MPa"))).toContain(
      '"sub":true',
    );
  });
  it("preserves native mathematical notation without flattening subscripts or Greek", () => {
    for (const s of [
      "MEd",
      "σ",
      "As,min",
      "λ = 34",
      "VRd,max",
      "m²",
      "N_{Ed}/A",
    ]) {
      const t = typography(s);
      expect(t.kind).toBe("latex");
      if (t.kind === "latex")
        expect(latexSvg(t.latex).svg).not.toContain("merror");
    }
    expect(typography("σ")).toEqual({ kind: "latex", latex: "\\sigma " });
  });
  it("switches the whole mixed expression to LaTeX for missing glyphs or complex typesetting", () => {
    const t = typography("Résistance fck = 25 MPa", {
      supports: (s) => !s.includes("é"),
    });
    expect(t.kind).toBe("latex");
    if (t.kind === "latex") expect(latexSvg(t.latex).svg).toContain("<svg");
    const advanced = typography("Résistance = \\frac{M_{Ed}}{z}");
    expect(advanced.kind).toBe("latex");
    if (advanced.kind === "latex") {
      expect(advanced.latex).toContain("\\frac{M_{Ed}}{z}");
      expect(advanced.latex).not.toContain("textbackslash");
      expect(latexSvg(advanced.latex).svg).not.toContain("merror");
    }
  });
  it("renders simple Greek TeX commands, delimited formulae and variant Greek glyphs", () => {
    for (const s of [
      String.raw`\varphi_{ef}`,
      String.raw`\lambda_{lim}`,
      String.raw`$N_{Ed}$`,
      String.raw`Contrôle : \(\lambda\leq\lambda_{lim}\)`,
      "ϕ",
      "ϑ",
      "µ",
    ]) {
      const t = typography(s);
      expect(t.kind).toBe("latex");
      if (t.kind === "latex") {
        expect(t.latex).not.toContain("textbackslash");
        expect(t.latex).not.toContain("$");
        const svg = latexSvg(t.latex).svg;
        expect(svg).not.toContain("merror");
        expect(svg).toContain("data-c=");
      }
    }
    const fallback = pdfText(
      "Contrôle φef = 2",
      9,
      490,
      (s) => !s.includes("φ"),
    );
    expect(fallback).toHaveProperty("svg");
    expect(latexSvg(String.raw`\lambda`).svg).toContain('fill="#000000"');
  });
});
