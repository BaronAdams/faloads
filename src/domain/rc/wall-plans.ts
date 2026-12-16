import type { RCWallModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import type { PlanMetadata, RCPlan } from "./plans";
import { transverseRules, type TransverseDetail } from "./transverse-details";
import {
  addPath,
  orthographicPlan,
  pinPoints,
  tieWire,
  uPoints,
  type OrthographicModel,
  type Point3,
} from "./orthographic-plan";

type Rect = { x: number; y: number; w: number; h: number };
export function wallPlanRectangles(m: RCWallModel): Rect[] {
  const g = m.geometry,
    t = g.thickness_m;
  return [
    { x: 0, y: -t / 2, w: g.length_m, h: t },
    ...(g.stiffeners ?? []).map((r) => ({
      x: r.position_m,
      y:
        r.side === "both"
          ? -r.length_m / 2
          : r.side === "A"
            ? -t / 2
            : t / 2 - r.length_m,
      w: r.thickness_m,
      h: r.length_m,
    })),
  ];
}
/** Union boundary: the T/cross intersections have no fictitious concrete face. */
export function wallPlanBoundary(rects: Rect[]): [number, number][][] {
  const xs = [...new Set(rects.flatMap((r) => [r.x, r.x + r.w]))].sort(
    (a, b) => a - b,
  );
  const ys = [...new Set(rects.flatMap((r) => [r.y, r.y + r.h]))].sort(
    (a, b) => a - b,
  );
  const inside = (i: number, j: number) =>
    i >= 0 &&
    j >= 0 &&
    i < xs.length - 1 &&
    j < ys.length - 1 &&
    rects.some(
      (r) =>
        (xs[i] + xs[i + 1]) / 2 > r.x - 1e-9 &&
        (xs[i] + xs[i + 1]) / 2 < r.x + r.w + 1e-9 &&
        (ys[j] + ys[j + 1]) / 2 > r.y - 1e-9 &&
        (ys[j] + ys[j + 1]) / 2 < r.y + r.h + 1e-9,
    );
  const edges: [number, number][][] = [];
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++)
      if (inside(i, j)) {
        if (!inside(i, j - 1))
          edges.push([
            [xs[i], ys[j]],
            [xs[i + 1], ys[j]],
          ]);
        if (!inside(i, j + 1))
          edges.push([
            [xs[i], ys[j + 1]],
            [xs[i + 1], ys[j + 1]],
          ]);
        if (!inside(i - 1, j))
          edges.push([
            [xs[i], ys[j]],
            [xs[i], ys[j + 1]],
          ]);
        if (!inside(i + 1, j))
          edges.push([
            [xs[i + 1], ys[j]],
            [xs[i + 1], ys[j + 1]],
          ]);
      }
  return edges;
}
/** Maximum design spacing is respected. No cutting lengths or order quantities inferred. */
export function wallBarPositions(
  length: number,
  axis: number,
  spacing: number,
): number[] {
  const a = Math.min(axis, length / 2),
    free = Math.max(0, length - 2 * a);
  const intervals = Math.max(1, Math.ceil(free / spacing));
  return Array.from(
    { length: free > 1e-9 ? intervals + 1 : 1 },
    (_, i) => a + (free * i) / intervals,
  );
}
function sampled(values: number[], max = 48) {
  if (values.length <= max) return values;
  return Array.from(
    { length: max },
    (_, i) => values[Math.round((i * (values.length - 1)) / (max - 1))],
  );
}
export function wallPlanReinforcement(
  rects: Rect[],
  r: RCResult,
  c: number,
  max = 128,
) {
  const s = r.reinforcement;
  c += (s.linkOffset_mm ?? 0) / 1000;
  const dots = new Map<string, [number, number]>(),
    lines: [number, number][][] = [];
  rects.forEach((rect, i) => {
    const alongX = i === 0,
      a = c + s.phi_mm / 2000,
      ah = c + s.phi_mm / 1000 + s.horizontalPhi_mm / 2000;
    const long = alongX ? rect.w : rect.h,
      thick = alongX ? rect.h : rect.w;
    for (const at of sampled(
      wallBarPositions(long, a, s.spacing_cm / 100),
      max,
    ))
      for (const face of [a, thick - a]) {
        const q: [number, number] = alongX
          ? [rect.x + at, rect.y + face]
          : [rect.x + face, rect.y + at];
        dots.set(q.map((v) => v.toFixed(7)).join(","), q);
      }
    for (const face of [ah, thick - ah])
      lines.push(
        alongX
          ? [
              [rect.x + c, rect.y + face],
              [rect.x + rect.w - c, rect.y + face],
            ]
          : [
              [rect.x + face, rect.y + c],
              [rect.x + face, rect.y + rect.h - c],
            ],
      );
  });
  return { vertical: [...dots.values()], horizontal: lines };
}
export function wallTiePositions(
  length: number,
  axis: number,
  barSpacing: number,
  maximumPitch: number,
) {
  const bars = wallBarPositions(length, axis, barSpacing);
  const pitch = bars.length > 1 ? bars[1] - bars[0] : maximumPitch;
  const every = Math.max(1, Math.floor((maximumPitch + 1e-10) / pitch));
  return bars.filter((_, i) => i % every === 0 || i === bars.length - 1);
}

export function wallTransverseDetail(
  m: RCWallModel,
  r: RCResult,
): TransverseDetail {
  const s = r.reinforcement;
  return {
    phi: s.linkPhi_mm ?? m.detailing.linkPhi_mm,
    verticalPhi: s.phi_mm,
    horizontalPhi: s.horizontalPhi_mm,
    required: s.linksRequired,
    dense:
      s.As_total_cm2_m >
      0.02 * (s.thickness_min_m ?? m.geometry.thickness_m) * 1e4,
    thickness: s.thickness_min_m ?? m.geometry.thickness_m,
    cover: m.detailing.cnom_mm,
    verticalSpacing: s.spacing_cm / 100,
    horizontalSpacing: s.horizontalSpacing_cm / 100,
    fck: m.materials.fck,
    fyk: m.materials.fyk,
  };
}
/** Complete physical cage, shared by all three projections (including every stiffener). */
export function wallReinforcementModel(
  m: RCWallModel,
  r: RCResult,
): OrthographicModel {
  const rects = wallPlanRectangles(m),
    H = m.geometry.height_m,
    s = r.reinforcement;
  const spec = wallTransverseDetail(m, r),
    rule = transverseRules(spec);
  const c = (m.detailing.cnom_mm + (s.linkOffset_mm ?? 0)) / 1000;
  const av = c + s.phi_mm / 2000,
    ah = c + s.phi_mm / 1000 + s.horizontalPhi_mm / 2000;
  const model: OrthographicModel = {
    bounds: {
      length: m.geometry.length_m,
      ymin: Math.min(...rects.map((q) => q.y)),
      ymax: Math.max(...rects.map((q) => q.y + q.h)),
      height: H,
    },
    concrete: [],
    steel: [],
  };
  const boundary = wallPlanBoundary(rects);
  const corners = new Map<
    string,
    { point: number[]; directions: Set<string> }
  >();
  for (const edge of boundary) {
    for (const z of [0, H])
      model.concrete.push(edge.map(([x, y]) => [x, y, z]));
    for (const [x, y] of edge) {
      const key = `${x},${y}`,
        entry = corners.get(key) ?? {
          point: [x, y],
          directions: new Set<string>(),
        };
      entry.directions.add(edge[0][0] === edge[1][0] ? "y" : "x");
      corners.set(key, entry);
    }
  }
  for (const {
    point: [x, y],
    directions,
  } of corners.values())
    if (directions.size > 1)
      model.concrete.push([
        [x, y, 0],
        [x, y, H],
      ]);
  model.labels = rects
    .slice(1)
    .map((q, i) => ({ at: [q.x, q.y + q.h, 0] as Point3, text: `R${i + 1}` }));
  rects.forEach((q, i) => {
    const alongX = i === 0,
      length = alongX ? q.w : q.h,
      thickness = alongX ? q.h : q.w;
    const pos = (u: number, v: number, z: number): Point3 =>
      alongX ? [q.x + u, q.y + v, z] : [q.x + v, q.y + u, z];
    const tangent: Point3 = alongX ? [1, 0, 0] : [0, 1, 0];
    const normal: Point3 = alongX ? [0, 1, 0] : [1, 0, 0];
    const bars = wallBarPositions(length, av, s.spacing_cm / 100);
    const levels = wallBarPositions(H, ah, s.horizontalSpacing_cm / 100);
    for (const u of bars)
      for (const v of [av, thickness - av])
        addPath(
          model,
          i === 0 ? "V" : `R${i}V`,
          [pos(u, v, c), pos(u, v, H - c)],
          "STEEL",
          s.phi_mm,
        );
    for (const z of levels)
      for (const v of [ah, thickness - ah]) {
        addPath(
          model,
          i === 0 ? "H" : `R${i}H`,
          [pos(c, v, z), pos(length - c, v, z)],
          "COMPRESSION",
          s.horizontalPhi_mm,
        );
        // Wires are located on real intersections, never on a free decorative grid.
        bars
          .filter(
            (_, j) =>
              j % Math.max(1, Math.floor(0.5 / (s.spacing_cm / 100))) === 0,
          )
          .forEach((u) => tieWire(model, pos(u, v, z), tangent));
      }
    for (const z of levels)
      for (const end of [false, true]) {
        const a = c + s.horizontalPhi_mm / 2000;
        const run = Math.min(rule.returnLength, Math.max(0.01, length - 2 * c));
        addPath(
          model,
          "U",
          uPoints(
            pos(end ? length - a : a, thickness / 2, z),
            tangent.map((v) => v * (end ? -1 : 1)) as Point3,
            normal,
            Math.max(0.01, thickness - 2 * ah),
            run,
          ),
          "STIRRUPS",
          s.horizontalPhi_mm,
          !rule.fitting || run < rule.returnLength,
        );
      }
    // Pin rows use actual horizontal bar levels unless a dense zone needs a closer pitch.
    const zlevels =
      levels.length > 1 && levels[1] - levels[0] <= rule.sy + 1e-9
        ? levels.filter(
            (_, j) =>
              j %
                Math.max(
                  1,
                  Math.floor(rule.sy / (levels[1] - levels[0]) + 1e-9),
                ) ===
              0,
          )
        : wallBarPositions(H, ah, rule.sy);
    if (spec.required)
      for (const z of zlevels)
        for (const u of wallTiePositions(
          length,
          av,
          s.spacing_cm / 100,
          rule.sx,
        ))
          addPath(
            model,
            "E",
            pinPoints(
              pos(u, av, z),
              pos(u, thickness - av, z),
              tangent,
              rule.phi,
            ),
            "STIRRUPS",
            rule.phi,
            !rule.fitting,
          );
    if (spec.dense)
      for (const z of zlevels) {
        const points = [
          pos(c, c, z),
          pos(length - c, c, z),
          pos(length - c, thickness - c, z),
          pos(c, thickness - c, z),
          pos(c, c, z),
        ];
        addPath(model, "C", points, "STIRRUPS", rule.phi, !rule.fitting);
      }
    if (i > 0)
      for (const z of levels) {
        // Joint position only: no credited force, diameter or verified anchorage.
        addPath(
          model,
          "VJ",
          [
            [q.x + c, -m.geometry.thickness_m / 2 + c, z],
            [q.x + q.w / 2, 0, z],
            [q.x + q.w - c, m.geometry.thickness_m / 2 - c, z],
          ],
          "STIRRUPS",
          6,
          true,
        );
      }
  });
  return model;
}
export function wallPlans(
  m: RCWallModel,
  r: RCResult,
  meta: PlanMetadata,
): RCPlan[] {
  if (r.kind !== "rc-wall" || !r.reinforcement)
    throw Error("Calcul de voile actualisé nécessaire pour établir le plan.");
  const s = r.reinforcement,
    spec = wallTransverseDetail(m, r),
    rule = transverseRules(spec);
  const f = (n: number) => Number(n.toFixed(2)).toLocaleString("fr-FR");
  const stiffeners = m.geometry.stiffeners ?? [];
  return [
    orthographicPlan(
      wallReinforcementModel(m, r),
      "Voile et raidisseurs · ferraillage complet",
      stiffeners.length ? "BA-VE" : "BA-V01",
      meta,
      [
        `V · verticales HA${s.phi_mm} / ${f(s.spacing_cm)} cm`,
        `H · horizontales HA${s.horizontalPhi_mm} / ${f(s.horizontalSpacing_cm)} cm`,
        ...(stiffeners.length
          ? [`R1…R${stiffeners.length} · mêmes nappes V et H`]
          : []),
        `U · rives HA${s.horizontalPhi_mm}, à chaque lit H`,
        `Retour U ≥ ${f(rule.returnLength)} m`,
        spec.required
          ? `E · HA${rule.phi}, x ≤ ${f(rule.sx * 100)} cm`
          : "E · épingles courantes dispensées",
        ...(spec.required
          ? [`E · z ≤ ${f(rule.sy * 100)} cm (${f(rule.density)}/m²)`]
          : []),
        spec.dense
          ? `C · HA${rule.phi}, z ≤ ${f(rule.sy * 100)} cm`
          : "C · cadres non requis hors zones denses",
        "L · fil de ligature aux croisements",
        ...(stiffeners.length
          ? ["VJ · jonctions en pointillé à justifier"]
          : []),
        `Enrobage extérieur : ${f(m.detailing.cnom_mm)} mm`,
        rule.fitting
          ? "Mandrins compatibles transversalement"
          : "Pointillés : encombrement à reprendre",
        "Ancrages / nœuds : justification requise",
      ],
    ),
  ];
}
