import { arialFonts } from "./arial-fonts";
import { typography } from "@/domain/report-typography";
import { latexSvg } from "./report-pdf";
export async function renderReportDrawing(svg: string) {
  const { normal: face } = await arialFonts();
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  if (doc.querySelector("parsererror"))
    throw Error("Le dessin de la note est invalide.");
  for (const text of doc.querySelectorAll("text")) {
    const value = text.textContent ?? "",
      x = Number(text.getAttribute("x") ?? 0),
      y = Number(text.getAttribute("y") ?? 0),
      size = Number(text.getAttribute("font-size") ?? 12),
      anchor = text.getAttribute("text-anchor") ?? "start";
    const t = typography(value, {
      supports: (s) =>
        Array.from(s).every(
          (c) => /\s/.test(c) || face.font.charToGlyphIndex(c) > 0,
        ),
    });
    const g = doc.createElementNS("http://www.w3.org/2000/svg", "g");
    if (text.hasAttribute("transform"))
      g.setAttribute("transform", text.getAttribute("transform")!);
    g.setAttribute("fill", text.getAttribute("fill") ?? "#17243f");
    if (t.kind === "latex") {
      const math = latexSvg(t.latex, size),
        m = new DOMParser().parseFromString(
          math.svg,
          "image/svg+xml",
        ).documentElement;
      const box = m.getAttribute("viewBox")!.split(/\s+/).map(Number),
        k = math.width / box[2],
        left =
          x -
          (anchor === "middle"
            ? math.width / 2
            : anchor === "end"
              ? math.width
              : 0);
      const inner = doc.createElementNS(g.namespaceURI, "g");
      inner.setAttribute("transform", `translate(${left},${y}) scale(${k})`);
      for (const child of Array.from(m.children))
        inner.append(doc.importNode(child, true));
      g.append(inner);
    } else {
      let current = x;
      const total = t.runs.reduce(
        (sum, r) =>
          sum +
          face.font.getAdvanceWidth(
            r.text,
            size * (r.script?.length ? 0.65 : 1),
          ),
        0,
      );
      if (anchor === "middle") current -= total / 2;
      else if (anchor === "end") current -= total;
      for (const r of t.runs) {
        const fs = size * (r.script?.length ? 0.65 : 1),
          dy =
            r.script === "sub"
              ? size * 0.2
              : r.script === "sup"
                ? -size * 0.38
                : 0;
        const p = doc.createElementNS(g.namespaceURI, "path");
        p.setAttribute(
          "d",
          face.font.getPath(r.text, current, y + dy, fs).toPathData(3),
        );
        g.append(p);
        current += face.font.getAdvanceWidth(r.text, fs);
      }
    }
    text.replaceWith(g);
  }
  return new XMLSerializer().serializeToString(doc.documentElement);
}
