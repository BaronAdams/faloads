import type { RCPlan, PlanPrimitive } from "@/domain/rc/plans";
import { planTikz } from "@/domain/rc/plans";
import { typography, type TextRun } from "@/domain/report-typography";
import { arialFonts, type ArialFace } from "./arial-fonts";
import { renderTikz } from "./tikz";
import { PLAN_COLORS } from "@/domain/rc/plan-data";
const pt = 72.27 / 25.4;
type Label = Extract<PlanPrimitive, { kind: "text" }>;
function arialPaths(runs: TextRun[], face: ArialFace, size: number) {
  let advance = 0,
    ascent = 0,
    descent = 0;
  const paths: string[] = [];
  for (const run of runs) {
    const fs = size * (run.script ? 0.65 : 1),
      dy =
        run.script === "sub"
          ? size * 0.2
          : run.script === "sup"
            ? -size * 0.38
            : 0;
    paths.push(
      `<path d="${face.font.getPath(run.text, advance, dy, fs).toPathData(3)}"/>`,
    );
    ascent = Math.max(
      ascent,
      (face.font.ascender / face.font.unitsPerEm) * fs - dy,
    );
    descent = Math.max(
      descent,
      (-face.font.descender / face.font.unitsPerEm) * fs + dy,
    );
    advance += face.font.getAdvanceWidth(run.text, fs);
  }
  return { paths: paths.join(""), advance, ascent, descent };
}
export async function renderRcPlan(plan: RCPlan) {
  const faces = await arialFonts();
  const labels: { paths: string; fill: string }[] = [];
  const source = planTikz(plan, false, (p: Label) => {
    const face = faces[p.bold ? "bold" : "normal"];
    const t = typography(p.text, {
      latex: p.latex,
      supports: (text) =>
        Array.from(text).every(
          (c) => /\s/.test(c) || face.font.charToGlyphIndex(c) > 0,
        ),
    });
    if (t.kind === "latex") return p.latex ?? `$${t.latex}$`;
    const a = arialPaths(t.runs, face, p.size * pt);
    const id =
      labels.push({ paths: a.paths, fill: PLAN_COLORS[p.layer] ?? "#111111" }) -
      1;
    // Reserve Arial's real metrics in TeX. The raw SVG carries Arial outlines;
    // mathematical nodes are still typeset by the unchanged TeX engine.
    const f = (v: number) => Math.max(0, v).toFixed(4);
    return `\\hbox to ${f(a.advance)}pt{\\vrule width0pt height${f(a.ascent)}pt depth${f(a.descent)}pt\\special{dvisvgm:raw <g data-arial="${id}" transform="translate({?x},{?y})"></g>}\\hss}`;
  });
  const svg = await renderTikz(source);
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  // Large glyph outlines stay outside TeX's bounded input-line buffer. TeX
  // positions measured boxes; each marker receives its genuine Arial paths.
  for (const marker of doc.querySelectorAll("[data-arial]")) {
    const label = labels[Number(marker.getAttribute("data-arial"))];
    marker.removeAttribute("data-arial");
    marker.setAttribute("data-font", "Arial");
    marker.setAttribute("fill", label.fill);
    marker.innerHTML = label.paths;
  }
  return new XMLSerializer().serializeToString(doc.documentElement);
}
