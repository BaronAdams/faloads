import { distributionSpacing, spacingNumber } from "./reinforcement-spacing";
import type { RCWallModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import type { PlanMetadata, RCPlan } from "./plans";
import {
  transverseRules,
  drawU,
  drawPin,
  drawTieWire,
  type TransverseDetail,
} from "./transverse-details";
import {
  barDistribution,
  distributionPlate,
  planNumber as f,
  schematicSheet,
  type Pen,
} from "./distribution-plan";
import {
  addPath,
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
export function wallDistributionGroups(m: RCWallModel, r: RCResult) {
  const s = r.reinforcement,
    c = (m.detailing.cnom_mm + (s.linkOffset_mm ?? 0)) / 1000;
  const make = (
    length: number,
    thickness: number,
    height: number,
    joint?: number,
  ) => ({
    length,
    thickness,
    height,
    joint,
    vertical: barDistribution(length, c + s.phi_mm / 2000, s.spacing_cm / 100),
    horizontal: barDistribution(
      height,
      c + s.phi_mm / 1000 + s.horizontalPhi_mm / 2000,
      s.horizontalSpacing_cm / 100,
    ),
  });
  const groups: { ids: number[]; part: ReturnType<typeof make> }[] = [];
  const keys = new Map<string, number>();
  for (const [i, st] of (m.geometry.stiffeners ?? []).entries()) {
    const joint =
      st.side === "both"
        ? st.length_m / 2
        : st.side === "A"
          ? m.geometry.thickness_m / 2
          : st.length_m - m.geometry.thickness_m / 2;
    const part = make(st.length_m, st.thickness_m, st.height_m, joint),
      key = JSON.stringify(part);
    const index = keys.get(key);
    if (index === undefined) {
      keys.set(key, groups.length);
      groups.push({ ids: [i + 1], part });
    } else groups[index].ids.push(i + 1);
  }
  return {
    main: make(
      m.geometry.length_m,
      m.geometry.thickness_m,
      m.geometry.height_m,
    ),
    groups,
  };
}
function wallLocationPlan(d: Pen, m: RCWallModel, r: RCResult) {
  const rects = wallPlanRectangles(m),
    L = m.geometry.length_m,
    minY = Math.min(...rects.map((q) => q.y)),
    maxY = Math.max(...rects.map((q) => q.y + q.h));
  const cuts = [
    ...new Set([0, L, ...rects.slice(1).flatMap((q) => [q.x, q.x + q.w])]),
  ].sort((a, b) => a - b);
  const weights = cuts.slice(1).map((v, i) => Math.sqrt(v - cuts[i]));
  const total = weights.reduce((a, b) => a + b, 0),
    widths = weights.map((w) => 2 + ((160 - 2 * weights.length) * w) / total);
  const xx = (v: number) => {
    let at = 25;
    for (let i = 0; i < widths.length; i++) {
      if (v <= cuts[i + 1] + 1e-9)
        return at + (widths[i] * (v - cuts[i])) / (cuts[i + 1] - cuts[i]);
      at += widths[i];
    }
    return 185;
  };
  const p = ([x, y]: number[]): [number, number] => [
    xx(x),
    128 + ((y - minY) / (maxY - minY)) * 34,
  ];
  d.text(18, 118, "COUPE HORIZONTALE · repérage des nappes et jonctions", 3);
  for (const edge of wallPlanBoundary(rects)) d.line(edge.map(p));
  const steel = wallPlanReinforcement(rects, r, m.detailing.cnom_mm / 1000, 8);
  for (const xy of steel.vertical) {
    const q = p(xy);
    d.circle(q[0], q[1], 0.35, "STEEL");
  }
  for (const line of steel.horizontal) d.line(line.map(p), "COMPRESSION");
  const spec = wallTransverseDetail(m, r),
    rule = transverseRules(spec),
    s = r.reinforcement,
    c = (m.detailing.cnom_mm + (s.linkOffset_mm ?? 0)) / 1000;
  rects.forEach((q, i) => {
    const along = i === 0,
      len = along ? q.w : q.h,
      thick = along ? q.h : q.w;
    const at = (u: number, v: number) =>
      p(along ? [q.x + u, q.y + v] : [q.x + v, q.y + u]);
    const ah = c + s.phi_mm / 1000 + s.horizontalPhi_mm / 2000;
    for (const end of [false, true]) {
      const a = c + s.horizontalPhi_mm / 2000,
        center = at(end ? len - a : a, thick / 2),
        to = at(end ? len - a - 0.05 : a + 0.05, thick / 2),
        v1 = at(end ? len - a : a, ah),
        v2 = at(end ? len - a : a, thick - ah);
      const run = Math.min(rule.returnLength, Math.max(0.01, len - 2 * c)),
        tail = at(end ? len - a - run : a + run, thick / 2);
      drawU(
        d,
        center[0],
        center[1],
        Math.hypot(v2[0] - v1[0], v2[1] - v1[1]),
        Math.hypot(tail[0] - center[0], tail[1] - center[1]),
        Math.atan2(to[1] - center[1], to[0] - center[0]),
        !rule.fitting || run < rule.returnLength,
      );
    }
    for (const u of [len * 0.25, len * 0.75]) {
      const a = at(u, ah),
        b = at(u, thick - ah);
      if (spec.required)
        drawPin(
          d,
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          Math.hypot(a[0] - b[0], a[1] - b[1]),
          along ? 0 : Math.PI / 2,
        );
      drawTieWire(d, a[0], a[1]);
    }
    if (spec.dense)
      d.line(
        [
          at(c, c),
          at(len - c, c),
          at(len - c, thick - c),
          at(c, thick - c),
          at(c, c),
        ],
        "STIRRUPS",
      );
    if (i > 0) {
      const v = p([q.x + q.w / 2, 0]);
      d.text(v[0], i % 2 ? 126 : 123, `R${i}`, 2.6, undefined, "center");
      d.line(
        [
          [v[0] - 1, v[1] - 1],
          [v[0], v[1] + 1],
          [v[0] + 1, v[1] - 1],
        ],
        "STIRRUPS",
        true,
      );
    }
  });
  d.text(
    18,
    170,
    `L = ${f(L)} m · axes X schématiques · symboles de répétition ; effectifs dans les flèches.`,
    2.5,
  );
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
    rule = transverseRules(spec),
    data = wallDistributionGroups(m, r),
    hasGroups = data.groups.length > 0;
  const names = (ids: number[]) =>
    ids.length > 4
      ? `Groupe R${ids[0]} (×${ids.length})`
      : ids.map((i) => `R${i}`).join(", ");
  const paint = (
    d: Pen,
    part: typeof data.main,
    title: string,
    x: number,
    width: number,
  ) =>
    distributionPlate(d, {
      title,
      length: part.length,
      height: part.height,
      x,
      y: 44,
      width,
      heightOnPaper: 50,
      joint: part.joint,
      rows: [
        {
          z: part.height / 2,
          upper: `V · ${2 * part.vertical.count} HA${s.phi_mm} au total (${part.vertical.count}/face)`,
          lower: `${distributionSpacing(part.vertical).text} par face`,
        },
      ],
      horizontal: `H · ${part.horizontal.count} lits HA${s.horizontalPhi_mm}/face · ${distributionSpacing(part.horizontal).text}`,
      pins: spec.required,
      dense: spec.dense,
    });
  const d = schematicSheet(
    "Voile et raidisseurs · répartition des armatures",
    hasGroups ? "BA-VE" : "BA-V01",
    meta,
  );
  paint(d, data.main, "VOILE PRINCIPAL", 30, 116);
  if (hasGroups)
    paint(
      d,
      data.groups[0].part,
      names(data.groups[0].ids) + " · PAR RAIDISSEUR",
      178,
      104,
    );
  d.text(
    18,
    106,
    "V : barres verticales · H : lits horizontaux · flèches perpendiculaires aux aciers.",
    2.5,
  );
  wallLocationPlan(d, m, r);
  const legend = [
    "V / H · quantités par élément indiqué",
    "H · lits filants, par face",
    "Pas : maximum (≤) ou valeur arrondie (≈)",
    `U · rives HA${s.horizontalPhi_mm} · retours ≥ ${f(rule.returnLength)} m`,
    spec.required
      ? `E · HA${rule.phi} · x ≤ ${spacingNumber(rule.sx * 100)} cm`
      : "E · épingles courantes dispensées",
    ...(spec.required
      ? [`E · pas vertical ≤ ${spacingNumber(rule.sy * 100)} cm`]
      : []),
    ...(spec.dense
      ? [
          `C · HA${rule.phi} · pas vertical ≤ ${spacingNumber(rule.sy * 100)} cm`,
        ]
      : []),
    "L · ligatures aux croisements",
    "VJ · jonctions en pointillé à justifier",
    `Enrobage extérieur : ${f(m.detailing.cnom_mm)} mm`,
    "Débit / recouvrements à détailler",
    ...data.groups
      .slice(0, 1)
      .map(
        (g) =>
          `${g.ids.map((i) => `R${i}`).join(", ")} · ${g.ids.length} élément(s) identique(s)`,
      ),
    ...(!rule.fitting ? ["Encombrement transversal à reprendre"] : []),
  ];
  legend.forEach((text, i) =>
    d.text(
      207,
      121 + i * Math.min(3.7, 50 / Math.max(1, legend.length - 1)),
      text,
      2.5,
    ),
  );
  const result = [d.plan];
  for (let index = 1; index < data.groups.length; index++) {
    const group = data.groups[index],
      name = names(group.ids);
    const sheet = schematicSheet(
      `Raidisseurs ${name} · répartition des armatures`,
      `BA-VR${String(index + 1).padStart(2, "0")}`,
      meta,
    );
    paint(sheet, group.part, `${name} · QUANTITÉS PAR RAIDISSEUR`, 30, 116);
    sheet.text(
      18,
      106,
      `${group.ids.length} élément(s) identique(s) · quantités et espacements par élément.`,
      2.5,
    );
    wallLocationPlan(sheet, m, r);
    legend
      .filter((text) => !text.includes("élément(s) identique(s)"))
      .forEach((text, i) =>
        sheet.text(
          207,
          121 + i * Math.min(3.7, 50 / Math.max(1, legend.length - 1)),
          text,
          2.5,
        ),
      );
    result.push(sheet.plan);
  }
  return result;
}
