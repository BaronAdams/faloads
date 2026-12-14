import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { reportNumber as f } from "../report-format";
export type RetainingForce = {
  id: string;
  name: string;
  group: number;
  V: number;
  H: number;
  M: number;
  x: number;
  z: number;
};
const esc = (s: string) =>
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
export function mechanicalCase(r: RCResult, label = "ELS caractéristique") {
  return (
    r.geo.rows.find((row: any) => row.label === label) ?? r.geo.rows.at(-2)
  );
}
export function mechanicalForces(
  r: RCResult,
  label?: string,
): RetainingForce[] {
  const row = mechanicalCase(r, label);
  return (r.geo.forces as RetainingForce[]).map((force) => ({
    ...force,
    V: force.V * row.factors[force.group],
    H: force.H * row.factors[force.group],
    M: force.M * row.factors[force.group],
  }));
}
/** Free-body diagram on the geotechnical fictitious plane. Points and distributed
 * forces are equivalent representations, not loads to add a second time. */
export function retainingMechanicalSvg(
  m: RetainingModel,
  r: RCResult,
  label?: string,
  theme = false,
  fontFactor = 1,
  compact = false,
) {
  const g = m.geometry,
    s = m.soil,
    l = m.loads,
    row = mechanicalCase(r, label),
    forces = mechanicalForces(r, label);
  const B = r.geo.width,
    He = r.geo.screenHeight,
    back = g.toe + g.stem,
    beta = (s.slope * Math.PI) / 180;
  const scale = Math.min((compact ? 430 : 350) / (B + 1), 320 / He),
    x = (v: number) => (compact ? 220 : 110) + v * scale,
    y = (v: number) => 465 - v * scale;
  const ink = theme ? "currentColor" : "#203041",
    mute = theme ? "var(--muted)" : "#eef1f3",
    load = theme ? "#f2a052" : "#9b5412",
    blue = theme ? "#87b5ed" : "#245c98";
  const text = (
    xx: number,
    yy: number,
    v: string,
    size = 14,
    anchor = "start",
  ) =>
    `<text x="${xx}" y="${yy}" fill="${ink}" font-size="${size * fontFactor}" style="font-size:${size * fontFactor}px" text-anchor="${anchor}">${esc(v)}</text>`;
  const arrow = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    color: string,
    dash = false,
  ) => {
    const angle = Math.atan2(by - ay, bx - ax),
      sz = 7;
    return `<path d="M${ax},${ay}L${bx},${by}M${bx - sz * Math.cos(angle - 0.45)},${by - sz * Math.sin(angle - 0.45)}L${bx},${by}L${bx - sz * Math.cos(angle + 0.45)},${by - sz * Math.sin(angle + 0.45)}" fill="none" stroke="${color}" stroke-width="1.7" ${dash ? 'stroke-dasharray="4 3"' : ""}/>`;
  };
  let out = `<g font-family="${theme ? "inherit" : "Arial"}" stroke-linejoin="round">`;
  out += theme
    ? `<title>Modèle mécanique · ${esc(row.label)}</title>`
    : text(500, 30, "Modèle mécanique · " + row.label, 19, "middle");
  out += text(
    500,
    62,
    compact
      ? "x et z en m · forces en kN/m"
      : "Forces par mètre de mur · x depuis le nez du patin · z depuis la sous-face",
    13,
    "middle",
  );
  out += `<path d="M${x(back)},${y(g.base)}V${y(g.base + g.height)}L${x(B)},${y(He)}V${y(0)}Z" fill="#d9ac75" fill-opacity=".22" stroke="#96734c" stroke-dasharray="5 4"/>`;
  out += `<path d="M${x(0)},${y(0)}H${x(B)}V${y(g.base)}H${x(back)}V${y(g.base + g.height)}H${x(back - g.top)}L${x(g.toe)},${y(g.base)}H${x(0)}Z" fill="${mute}" stroke="${ink}" stroke-width="1.6"/>`;
  if (g.type === "counterfort")
    out += `<path d="M${x(back)},${y(g.base + g.height)}L${x(B)},${y(g.base)}" stroke="${ink}" stroke-dasharray="6 4"/>`;
  // Surface distributions on the soil carried by the heel.
  if (l.permanent * row.factors[2] + l.variable * row.factors[3] > 0) {
    for (let i = 0; i < 5; i++) {
      const xx = back + ((B - back) * (i + 0.5)) / 5,
        zz = g.base + g.height + (xx - back) * Math.tan(beta);
      out += arrow(x(xx), y(zz) - 32, x(xx), y(zz) - 3, load);
    }
    out += text(
      x((back + B) / 2),
      y(He) - 48,
      `g = ${f(l.permanent * row.factors[2])} ; q = ${f(l.variable * row.factors[3])} kPa`,
      13,
      "middle",
    );
  }
  // Horizontal pressure distributions outside the fictitious screen, separated by source.
  const pressureX = x(B) + 32,
    pyTop = y(He),
    pyBottom = y(0),
    pGamma = s.gamma * He * r.geo.earth.horizontal * row.factors[1],
    pG = l.permanent * r.geo.earth.horizontal * row.factors[2],
    pQ = l.variable * r.geo.earth.horizontal * row.factors[3];
  const maxPressure = Math.max(1, pGamma, pG, pQ),
    pressureScale = 66 / maxPressure;
  out += `<path d="M${x(B)},${pyTop}V${pyBottom}" stroke="${ink}" stroke-dasharray="6 4"/>`;
  for (const [index, pressure, title] of [
    [0, pGamma, "Terres"],
    [1, pG, "g"],
    [2, pQ, "q"],
  ] as [number, number, string][]) {
    const px = pressureX + index * 80,
      w = Math.max(1, pressure * pressureScale);
    out += `<path d="M${px},${pyTop}L${px + (index === 0 ? 0 : w)},${pyTop}L${px + w},${pyBottom}H${px}Z" fill="${load}" fill-opacity=".12" stroke="${load}"/>`;
    for (let j = 1; pressure > 0 && j <= 5; j++) {
      const yy = pyTop + ((pyBottom - pyTop) * j) / 6,
        ww = index === 0 ? (w * j) / 6 : w;
      out += arrow(px + Math.max(ww, 9), yy, px, yy, load);
    }
    if (compact) out += text(px + 10, pyTop - 15, title, 12, "middle");
    else {
      out += text(px, pyBottom + 22, `${title}`, 12);
      out += text(px, pyBottom + 42, f(pressure), 12);
    }
  }
  if (compact) {
    for (const [i, title, value] of [
      [0, "Terres", pGamma],
      [1, "g", pG],
      [2, "q", pQ],
    ] as [number, string, number][])
      out += text(
        pressureX,
        pyBottom + 26 + i * 24,
        `${title} : ${f(value)} kPa`,
        12,
      );
  } else out += text(pressureX, pyBottom + 61, "Pressions · kPa", 12);
  out += text(
    x(back + (B - back) * 0.4),
    y(g.base + g.height + (B - back) * 0.4 * Math.tan(beta)) + 28,
    `β = ${f(s.slope)}°`,
    13,
  );
  // Actual points of application; identifiers refer to the force schedule.
  const active = forces.filter(
    (force) => Math.abs(force.V) + Math.abs(force.H) > 1e-10,
  );
  for (const force of active) {
    const xx = x(force.x),
      yy = y(force.z),
      mag = Math.hypot(force.H, force.V),
      len = 38,
      dx = (-force.H / mag) * len,
      dy = (force.V / mag) * len;
    out += arrow(xx - dx, yy - dy, xx, yy, load);
    out += `<circle cx="${xx}" cy="${yy}" r="2.5" fill="${load}"/>`;
    const same = active.filter(
        (a) => Math.abs(a.x - force.x) < 1e-9 && Math.abs(a.z - force.z) < 1e-9,
      ),
      index = same.findIndex((a) => a.id === force.id);
    if (same.length > 1) {
      const side = force.H > 0 ? 1 : -1,
        lx = force.H > 0 ? xx + 80 : xx - 24 * fontFactor,
        ly = yy + ((force.H > 0 ? -24 : -12) + index * 20) * fontFactor;
      out += `<path d="M${xx},${yy}L${lx},${ly + 2 * fontFactor}" fill="none" stroke="${ink}" stroke-width=".8"/>`;
      out += text(lx + side * 3, ly, force.id, 12, side < 0 ? "end" : "start");
    } else
      out += text(
        xx + (force.H > 0 ? -9 : 7),
        yy - 9,
        force.id,
        12,
        force.H > 0 ? "end" : "start",
      );
  }
  // Contact pressure in the compressed zone, and balancing reactions.
  const q = (v: number) => {
    if (row.contact === 1) return row.left + ((row.right - row.left) * v) / B;
    const span = row.contact * B;
    if (span <= 0) return 0;
    return row.peak * Math.max(0, 1 - (row.e >= 0 ? v : B - v) / span);
  };
  const reactionBase = 590,
    coords = Array.from({ length: 25 }, (_, i) => [
      x((B * i) / 24),
      reactionBase - (q((B * i) / 24) / Math.max(1, row.peak)) * 55,
    ]);
  if (row.effective > 0) {
    out += `<path d="M${x(0)},${reactionBase}L${coords.map((v) => v.join(",")).join("L")}L${x(B)},${reactionBase}Z" fill="${blue}" fill-opacity=".12" stroke="${blue}"/>`;
    for (let i = 0; i < 8; i++) {
      const xx = (B * (i + 0.5)) / 8,
        qq = q(xx);
      if (qq > 0)
        out += arrow(
          x(xx),
          reactionBase,
          x(xx),
          reactionBase - (qq / row.peak) * 48,
          blue,
        );
    }
    out += text(
      x(0),
      reactionBase + 22,
      `σp = ${f(row.left)} ; σt = ${f(row.right)} kPa`,
      13,
    );
    out += arrow(x(B / 2 - row.e), y(0) + 42, x(B / 2 - row.e), y(0) + 3, blue);
  }
  if (row.effective <= 0)
    out += text(
      x(0),
      reactionBase,
      "Résultante hors emprise : contact comprimé impossible.",
      13,
    );
  out += arrow(
    x(B / 2),
    reactionBase + 50,
    x(B / 2) + 50,
    reactionBase + 50,
    blue,
  );
  out += text(
    x(B / 2) + 58,
    reactionBase + 54,
    `H à équilibrer = ${f(Math.abs(row.H))} kN/m`,
    13,
  );
  // Compact right-hand force schedule: values use exactly the displayed combination.
  if (!compact) {
    out += text(720, 114, "Résultantes équivalentes", 15);
    out += text(720, 139, "Repère", 12);
    out += text(830, 139, "V ↓", 12);
    out += text(913, 139, "H ←", 12);
    let yy = 165;
    for (const a of forces) {
      out += text(
        720,
        yy,
        a.id +
          " · " +
          a.name
            .replace("Surcharge permanente sur talon", "Surcharge g · talon")
            .replace("Surcharge variable sur talon", "Surcharge q · talon"),
        14,
      );
      out += text(843, yy + 16, f(a.V), 14, "end");
      out += text(938, yy + 16, f(a.H), 14, "end");
      yy += 39;
    }
    out += text(720, yy + 8, "V et H en kN/m", 12);
  }
  out += text(
    500,
    compact ? 680 : 705,
    compact
      ? "Les repères identifient les poids et poussées."
      : "Répartitions et résultantes représentent les mêmes actions : ne pas les additionner.",
    13,
    "middle",
  );
  if (!compact)
    out += text(
      500,
      675,
      `V = ${f(row.V)} kN/m · H = ${f(row.H)} kN/m · M = ${f(row.M)} kN·m/m`,
      14,
      "middle",
    );
  if (compact)
    out += text(
      500,
      715,
      `V = ${f(row.V)} kN/m · H = ${f(row.H)} kN/m`,
      14,
      "middle",
    );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="750" viewBox="0 0 1000 750">${out}</g></svg>`;
}
