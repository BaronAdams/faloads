import type { RetainingModel } from "./model";
import { retainingTypes } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { reportNumber as f } from "../report-format";
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
/** Same measured section for the workspace and the report. No decorative reinforcement. */
export function retainingSvg(
  m: RetainingModel,
  r?: RCResult,
  theme = false,
  fontFactor = 1,
  compact = false,
) {
  const g = m.geometry,
    s = m.soil,
    B = g.toe + g.stem + g.heel;
  const beta = (s.slope * Math.PI) / 180;
  const back = g.toe + g.stem,
    right = Math.max(B + 1.5, back + 3);
  const scale = Math.min(
    690 / (right + 0.7),
    300 / (g.height + g.base + (right - back) * Math.tan(beta)),
  );
  const x = (v: number) => 500 + (v - (right - 0.7) / 2) * scale;
  const y = (v: number) => 425 - v * scale;
  const surface = (v: number) =>
    g.base + g.height + (v - back) * Math.tan(beta);
  const ink = theme ? "currentColor" : "#263442",
    concrete = theme ? "var(--muted)" : "#e7ebee";
  const text = (
    xx: number,
    yy: number,
    t: string,
    size = 15,
    anchor = "start",
  ) =>
    `<text x="${xx}" y="${yy}" font-size="${size * fontFactor}" style="font-size:${size * fontFactor}px" text-anchor="${anchor}" fill="${ink}">${escape(t)}</text>`;
  let content = `<g font-family="${theme ? "inherit" : "Arial"}" stroke-linejoin="round">`;
  content += `<path d="M${x(back)},${y(g.base)}L${x(back)},${y(surface(back))}L${x(right)},${y(surface(right))}V${y(0)}H${x(B)}V${y(g.base)}Z" fill="#d9ac75" fill-opacity=".65" stroke="#96734c"/>`;
  content += `<path d="M${x(-0.7)},${y(0)}H${x(right)}V${y(-0.65)}H${x(-0.7)}Z" fill="#a4b7d5" fill-opacity=".6" stroke="#718cac"/>`;
  if (g.depth > g.base)
    content += `<path d="M${x(-0.7)},${y(g.depth)}H${x(g.toe)}V${y(g.base)}H${x(0)}V${y(0)}H${x(-0.7)}Z" fill="#d9ac75" fill-opacity=".65"/>`;
  content += `<path d="M${x(0)},${y(0)}H${x(B)}V${y(g.base)}H${x(back)}V${y(g.base + g.height)}H${x(back - g.top)}L${x(g.toe)},${y(g.base)}H${x(0)}Z" fill="${concrete}" stroke="${ink}" stroke-width="2"/>`;
  if (g.type === "counterfort")
    content += `<path d="M${x(back)},${y(g.base + g.height)}L${x(B)},${y(g.base)}H${x(back)}Z" fill="${concrete}" fill-opacity=".7" stroke="${ink}" stroke-dasharray="7 4"/>`;
  if (m.loads.permanent + m.loads.variable > 0) {
    for (let i = 0; i < 6; i++) {
      const v = back + 0.35 + ((right - back - 0.7) * i) / 5,
        yy = y(surface(v));
      content += `<path d="M${x(v)},${yy - (compact ? 24 : 42)}V${yy - 5}m-5,-8l5,8l5,-8" stroke="#b77318" fill="none" stroke-width="2"/>`;
    }
    content += compact
      ? text(
          500,
          85,
          `g = ${f(m.loads.permanent)} · q = ${f(m.loads.variable)} kPa`,
          14,
          "middle",
        )
      : text(
          x(back + 0.2),
          y(surface(right)) - 60,
          `g = ${f(m.loads.permanent)} · q = ${f(m.loads.variable)} kPa`,
          14,
        );
  }
  if (!compact) content += text(500, 32, retainingTypes[g.type], 20, "middle");
  content += text(
    x(back) + 16,
    y(g.base + g.height / 2),
    `β = ${f(s.slope)}° · φ′ = ${f(s.phi)}°`,
    14,
  );
  content += text(
    x(back) + 16,
    y(g.base + g.height / 2) + 23 * fontFactor,
    `γ = ${f(s.gamma)} kN/m³`,
    14,
  );
  content += `<path d="M${x(0)},${y(-0.85)}H${x(B)}m0,-5v10M${x(0)},${y(-0.85) - 5}v10" fill="none" stroke="${ink}"/>`;
  content += text(
    (x(0) + x(B)) / 2,
    y(-0.85) + 23,
    compact
      ? `B = ${f(B)} m`
      : `B = ${f(B)} m · patin ${f(g.toe)} · voile ${f(g.stem)} · talon ${f(g.heel)}`,
    14,
    "middle",
  );
  content += compact
    ? text(500, 50, `H = ${f(g.height)} m · voile ${f(g.stem)} m`, 14, "middle")
    : text(
        x(0) - 18,
        y(g.base + g.height / 2),
        `H = ${f(g.height)} m`,
        14,
        "end",
      );
  content += text(
    500,
    550,
    compact
      ? `Semelle ${f(g.base)} m · D = ${f(g.depth)} m`
      : `Semelle ${f(g.base)} m · encastrement ${f(g.depth)} m · longueur ${f(g.length)} m`,
    14,
    "middle",
  );
  if (compact && g.type !== "counterfort")
    content += text(
      500,
      582,
      `Patin ${f(g.toe)} m · talon ${f(g.heel)} m`,
      14,
      "middle",
    );
  if (g.type === "counterfort")
    content += text(
      500,
      582,
      `Contreforts : entraxe ${f(g.spacing)} m · épaisseur ${f(g.rib)} m`,
      14,
      "middle",
    );
  if (r?.geo?.ok) {
    const row = r.geo.rows.reduce((a: any, b: any) =>
      Math.abs(a.e) > Math.abs(b.e) ? a : b,
    );
    const xr = x(B / 2 - row.e);
    content += `<path d="M${xr},${y(0) - 20}v45m-5,-8l5,8l5,-8" stroke="#be3e47" fill="none" stroke-width="2"/>`;
    content += text(
      500,
      606,
      compact
        ? `${row.label} · e = ${f(row.e)} m`
        : `Résultante ${row.label} : e = ${f(row.e)} m (vers le patin si e > 0)`,
      14,
      "middle",
    );
  }
  content += text(
    500,
    638,
    compact
      ? "Géotechnique puis dimensionnement Béton Armé"
      : r?.geo?.ok
        ? "Coupe géométrique · ferraillage dans les résultats et la note"
        : "Coupe géométrique · vérification du sol avant le calcul BA",
    13,
    "middle",
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="670" viewBox="0 0 1000 670">${content}</g></svg>`;
}
