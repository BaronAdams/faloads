import { wallPlanAuxiliary } from "./wall-plans";
import type { RCWallModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import { drawing, scaleFor, type PlanMetadata } from "./plans";
const f = (v: number) => Number(v.toFixed(3)).toLocaleString("fr-FR");
/** Large common horizontal cut; positive y points upwards, as in a plan. */
export function wallTopPlan(
  m: RCWallModel,
  r: RCResult,
  meta: PlanMetadata,
  data: {
    rects: { x: number; y: number; w: number; h: number }[];
    boundary: [number, number][][];
    steel: { vertical: [number, number][]; horizontal: [number, number][][] };
  },
) {
  const g = m.geometry,
    s = r.reinforcement,
    rects = data.rects;
  const minY = Math.min(...rects.map((v) => v.y)),
    maxY = Math.max(...rects.map((v) => v.y + v.h));
  const ratio = Math.max(
    scaleFor(g.length_m * 1000, 164 + 1e-7),
    scaleFor((maxY - minY) * 1000, 96 + 1e-7),
  );
  const x = 23 + (164 - (g.length_m * 1000) / ratio) / 2,
    y = 48 + (96 - ((maxY - minY) * 1000) / ratio) / 2;
  const p = ([xx, yy]: number[]): [number, number] => [
    x + (xx * 1000) / ratio,
    y + ((maxY - yy) * 1000) / ratio,
  ];
  const d = drawing(
    "Voile et raidisseurs — ferraillage en vue de dessus",
    "BA-VE",
    `plan 1:${ratio}`,
    meta,
  );
  d.text(15, 30, `COUPE HORIZONTALE D’ENSEMBLE · 1:${ratio}`, 3.1);
  d.text(
    15,
    36,
    "Toutes les nappes sur une même vue · verticales en section, horizontales en projection",
    2.2,
  );
  for (const edge of data.boundary) d.line(edge.map(p));
  const steel = data.steel;
  for (const line of steel.horizontal) d.line(line.map(p), "COMPRESSION");
  for (const point of steel.vertical) {
    const at = p(point);
    d.circle(at[0], at[1], 0.5, "STEEL");
  }
  wallPlanAuxiliary(d, m, r, rects, p, ratio);
  const axis0 = p([0, 0]),
    axis1 = p([g.length_m, 0]);
  d.line(
    [
      [axis0[0] - 3, axis0[1]],
      [axis1[0] + 3, axis1[1]],
    ],
    "DIMENSIONS",
    true,
  );
  d.text(
    (axis0[0] + axis1[0]) / 2,
    axis0[1] + 7,
    "V · axe du voile",
    2.4,
    undefined,
    "center",
  );
  for (const [i, st] of (g.stiffeners ?? []).entries()) {
    const q = rects[i + 1],
      top = p([q.x + q.w / 2, q.y + q.h]),
      joint = p([q.x + q.w / 2, 0]);
    d.text(top[0], top[1] - 5, `R${i + 1}`, 2.6, undefined, "center");
    const sign = st.position_m < g.length_m / 2 ? 1 : -1;
    d.line([joint, [joint[0] + sign * 8, joint[1] + 10]], "DIMENSIONS");
    d.text(
      joint[0] + sign * 10,
      joint[1] + 12,
      `J${i + 1}`,
      2.4,
      undefined,
      "center",
    );
  }
  d.dim(x, x + (g.length_m * 1000) / ratio, 159, `L = ${f(g.length_m)} m`);
  const vdim = (xx: number, top: number, bottom: number, label: string) => {
    d.line(
      [
        [xx, top],
        [xx, bottom],
      ],
      "DIMENSIONS",
    );
    for (const yy of [top, bottom])
      d.line(
        [
          [xx - 1.5, yy],
          [xx + 1.5, yy],
        ],
        "DIMENSIONS",
      );
    d.text(xx - 2, (top + bottom) / 2, label, 2.3, undefined, "right");
  };
  const one = g.stiffeners?.length === 1 && g.stiffeners[0].side === "both";
  if (one) {
    const mid = p([0, 0])[1],
      top = p([0, maxY])[1],
      bottom = p([0, minY])[1];
    vdim(18, top, mid, `${f(maxY)} m`);
    vdim(18, mid, bottom, `${f(-minY)} m`);
    d.text(
      15,
      168,
      "Raidisseur centré : l’axe du voile partage sa longueur en deux parties égales.",
      2.2,
    );
  } else {
    vdim(18, p([0, maxY])[1], p([0, minY])[1], `${f(maxY - minY)} m`);
    const rs = g.stiffeners ?? [];
    const sorted = [...rs].sort((a, b) => a.position_m - b.position_m);
    const U =
      sorted.length === 2 &&
      sorted.every((v) => v.side === "A") &&
      Math.abs(sorted[0].position_m) < 1e-8 &&
      Math.abs(sorted[1].position_m + sorted[1].thickness_m - g.length_m) <
        1e-8;
    if (U) {
      const left = sorted[0].thickness_m,
        right = sorted[1].position_m;
      const head = Math.min(...rs.map((v) => v.length_m - g.thickness_m / 2)),
        inner = g.thickness_m / 2;
      const a = p([left, inner + (head - inner) * 0.18]),
        b = p([right, inner + (head - inner) * 0.18]);
      d.dim(a[0], b[0], a[1], `${f(right - left)} m libres`);
      const vv = p([right, head]),
        ww = p([right, inner]);
      vdim(vv[0] - 11, vv[1], ww[1], `${f(head - inner)} m libres`);
    }
    d.text(
      15,
      168,
      "Repères J : transmission des efforts et détails de liaison à justifier.",
      2.2,
    );
  }
  d.text(204, 30, "NAPPES · CHAQUE PAREMENT", 3.1);
  d.text(204, 40, "Élément", 2.2);
  d.text(224, 40, "Verticales V", 2.2);
  d.text(258, 40, "Horizontales H", 2.2);
  const names = ["V", ...(g.stiffeners ?? []).map((_, i) => `R${i + 1}`)];
  const gap = names.length > 9 ? 5 : 6;
  names.forEach((name, i) => {
    d.text(204, 49 + i * gap, name, 2.5);
    d.text(224, 49 + i * gap, `HA${s.phi_mm} / ${f(s.spacing_cm)} cm`, 2.3);
    d.text(
      258,
      49 + i * gap,
      `HA${s.horizontalPhi_mm} / ${f(s.horizontalSpacing_cm)} cm`,
      2.3,
    );
  });
  const after = Math.max(81, 49 + names.length * gap + 7);
  d.text(204, after, `Enrobage nominal : ${f(m.detailing.cnom_mm)} mm`, 2.3);
  d.text(204, after + 7, "Points rouges : aciers verticaux", 2.3);
  d.text(204, after + 14, "Traits bleus : aciers horizontaux", 2.3);
  d.text(204, after + 21, "Deux nappes sur chaque élément.", 2.3);
  if (names.length < 8) {
    d.text(204, after + 31, "Géométrie et coupes locales :", 2.3);
    d.text(204, after + 37, "voir les planches BA-V01 et suivantes.", 2.2);
  }
  d.text(204, 151, "J · jonctions et renforts à justifier", 2.4);
  d.text(204, 158, "Ancrages et recouvrements à détailler.", 2.2);
  d.text(204, 164, "U/E/C/L : détails sur BA-VD ; VJ à justifier.", 2.2);
  return d.plan;
}
