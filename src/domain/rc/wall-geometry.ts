import type { RCWallModel } from "./wall-model";
import { wallPlanBoundary, wallPlanRectangles } from "./wall-plans";
const f = (v: number) => Number(v.toFixed(3)).toLocaleString("fr-FR");
/** Orthogonal, dimensioned concrete geometry. No reinforcement or stale result image. */
export function wallGeometrySvg(m: RCWallModel) {
  const g = m.geometry,
    rects = wallPlanRectangles(m);
  const ymin = Math.min(...rects.map((r) => r.y)),
    ymax = Math.max(...rects.map((r) => r.y + r.h));
  const scale = Math.min(285 / g.length_m, 145 / (ymax - ymin));
  const p = (x: number, y: number): [number, number] => [
    55 + x * scale,
    64 + (200 - (ymax - ymin) * scale) / 2 + (ymax - y) * scale,
  ];
  let body = "";
  const line = (a: number[], b: number[], color = "#171717", dash = false) =>
    `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" fill="none" stroke="${color}" stroke-width="1"${dash ? ' stroke-dasharray="4 3"' : ""}/>`;
  const text = (
    x: number,
    y: number,
    s: string,
    size = 11,
    anchor = "middle",
  ) =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="#111">${s}</text>`;
  const dim = (a: number[], b: number[], label: string) => {
    body += line(a, b);
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy),
      nx = (-dy / l) * 3,
      ny = (dx / l) * 3;
    for (const q of [a, b])
      body += line([q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny]);
    body += text(
      (a[0] + b[0]) / 2 + (dy ? -8 : 0),
      (a[1] + b[1]) / 2 + (dy ? 0 : -7),
      label,
      10,
      dy ? "end" : "middle",
    );
  };
  body += text(195, 23, "VUE EN PLAN · COUPE HORIZONTALE", 12);
  for (const r of rects) {
    const top = p(r.x, r.y + r.h);
    body += `<rect x="${top[0]}" y="${top[1]}" width="${r.w * scale}" height="${r.h * scale}" fill="#eef1f5"/>`;
  }
  for (const edge of wallPlanBoundary(rects))
    body += line(p(...edge[0]), p(...edge[1]));
  const a = p(0, 0),
    b = p(g.length_m, 0);
  body += line([a[0] - 10, a[1]], [b[0] + 10, b[1]], "#526882", true);
  dim([a[0], 290], [b[0], 290], `L = ${f(g.length_m)} m`);
  dim([35, p(0, ymax)[1]], [35, p(0, ymin)[1]], `Σy = ${f(ymax - ymin)} m`);
  body += text(
    195,
    315,
    `Épaisseur t = ${f(g.thickness_m)} m · face A vers +y`,
    11,
  );
  body += text(
    195,
    333,
    "x → le long du voile ; y ↑ perpendiculaire au voile",
    10,
  );
  for (let i = 1; i < rects.length; i++) {
    const r = rects[i],
      at = p(r.x + r.w / 2, r.y + r.h / 2);
    body += text(at[0] + 10, at[1] - 9, `R${i}`, 10, "start");
  }
  const es = Math.min(250 / g.length_m, 200 / g.height_m),
    ex = 420 + (250 - g.length_m * es) / 2,
    ey = 64;
  body += text(548, 23, "ÉLÉVATION DU VOILE PRINCIPAL", 12);
  body += `<rect x="${ex}" y="${ey}" width="${g.length_m * es}" height="${g.height_m * es}" fill="#eef1f5" stroke="#171717"/>`;
  dim([ex, 290], [ex + g.length_m * es, 290], `L = ${f(g.length_m)} m`);
  dim([ex - 15, ey], [ex - 15, ey + g.height_m * es], `H = ${f(g.height_m)} m`);
  const held = (y: number) => {
    body += line([ex, y], [ex + g.length_m * es, y], "#2865b0");
    for (let x = ex; x < ex + g.length_m * es; x += 10)
      body += line([x, y], [x - 5, y + 6], "#2865b0");
  };
  held(ey + g.height_m * es);
  if (g.support !== "cantilever") held(ey);
  for (const r of g.stiffeners ?? []) {
    const x = ex + (r.position_m + r.thickness_m / 2) * es;
    body += line([x, ey], [x, ey + g.height_m * es], "#526882", true);
  }
  const support = {
    cantilever: "Console : encastré en pied",
    two: "Maintiens en tête et en pied",
    three: "Trois rives · retour à confirmer",
    four: "Quatre rives · retours à confirmer",
  }[g.support];
  body += text(548, 315, support, 11);
  body += text(
    548,
    333,
    "Dimensions et positions des raidisseurs : tableau associé",
    10,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="350" viewBox="0 0 720 350"><rect width="720" height="350" fill="white"/><g font-family="Arial,sans-serif">${body}</g></svg>`;
}
