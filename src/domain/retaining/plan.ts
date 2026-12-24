import {
  distributionSpacing,
  spacingNumber,
} from "../rc/reinforcement-spacing";
import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import {
  transverseRules,
  type TransverseDetail,
} from "../rc/transverse-details";
import { wallBarPositions, wallTiePositions } from "../rc/wall-plans";
import {
  addPath,
  boxEdges,
  pinPoints,
  tieWire,
  uPoints,
  type OrthographicModel,
  type Point3,
} from "../rc/orthographic-plan";
import {
  barDistribution,
  distributionPlate,
  doubleArrow,
  planNumber as f,
  quantity,
  schematicSheet,
  transverseProfile,
  type Pen,
} from "../rc/distribution-plan";
import { drawTieWire } from "../rc/transverse-details";

export function schedules(r: RCResult) {
  const sections = r.reinforcement.sections as any[];
  const stem = sections.filter((s) => s.label.startsWith("Voile ·"));
  const largest = (items: any[], key: string) =>
    items.reduce((a, b) => (a[key].area_mm2 >= b[key].area_mm2 ? a : b));
  const face = (name: string, upper: boolean) => {
    const records = sections.filter((s) => s.label.startsWith(name));
    return records.length
      ? records
          .map((s) =>
            (upper === (name === "Talon")) !== s.label.includes("inversion")
              ? s.main
              : s.opposite,
          )
          .reduce((a, b) => (a.area_mm2 >= b.area_mm2 ? a : b))
      : undefined;
  };
  const horizontalBars = [
    ...stem.map((s) => s.secondary),
    ...sections
      .filter((s) => s.label.startsWith("Voile entre contreforts"))
      .flatMap((s) => [s.main, s.opposite]),
  ].reduce((a, b) => (a.area_mm2 >= b.area_mm2 ? a : b));
  return {
    sections,
    stem,
    primary: largest(stem, "main"),
    opposite: largest(stem, "opposite"),
    horizontal: { secondary: horizontalBars },
    face,
  };
}
/** Full length, both stem faces, both foundation layers and every rib. */
export function retainingReinforcementModel(
  m: RetainingModel,
  r: RCResult,
): OrthographicModel {
  const g = m.geometry,
    B = r.geo.width,
    back = g.toe + g.stem,
    H = g.base + g.height;
  const { sections, primary, opposite, horizontal, face } = schedules(r);
  const spec = retainingTransverseDetail(m, r),
    rule = transverseRules(spec);
  const axis =
    (m.detailing.cover +
      Math.max(...sections.map((s) => s.links?.offset_mm ?? 0)) +
      m.detailing.phi / 2) /
    1000;
  const ah = axis + m.detailing.phi / 1000;
  const thickness = (z: number) =>
    g.top + ((g.stem - g.top) * (H - z)) / g.height;
  const model: OrthographicModel = {
    bounds: { length: g.length, ymin: 0, ymax: B, height: H },
    concrete: boxEdges(0, 0, 0, g.length, B, g.base),
    steel: [],
    planCut: { z: g.base + g.height / 2, foundationTop: g.base },
  };
  const profile = [
    [g.toe, g.base],
    [back, g.base],
    [back, H],
    [back - g.top, H],
    [g.toe, g.base],
  ];
  for (const x of [0, g.length])
    model.concrete.push(profile.map(([y, z]) => [x, y, z]));
  for (const [y, z] of profile.slice(0, 4))
    model.concrete.push([
      [0, y, z],
      [g.length, y, z],
    ]);
  for (const [bars, rear, mark] of [
    [primary.main, true, "1"],
    [opposite.opposite, false, "2"],
  ] as const) {
    for (const x of wallBarPositions(g.length, axis, bars.spacing / 1000)) {
      const footY = rear ? back - axis : g.toe + axis;
      const direction = rear ? 1 : -1;
      const available = rear ? B - axis - footY : footY - axis;
      const anchorage = (rear ? primary : opposite).anchorage / 1000;
      addPath(
        model,
        mark,
        [
          [x, footY + direction * Math.min(anchorage, available), axis],
          [x, footY, axis],
          [x, footY, g.base + axis],
          [x, rear ? back - axis : back - g.top + axis, H - axis],
        ],
        rear ? "STEEL" : "COMPRESSION",
        bars.phi,
        available < anchorage,
      );
    }
  }
  const levels = wallBarPositions(
    g.height,
    ah,
    horizontal.secondary.spacing / 1000,
  ).map((z) => g.base + z);
  for (const z of levels) {
    const t = thickness(z);
    for (const y of [back - ah, back - t + ah]) {
      addPath(
        model,
        "H",
        [
          [axis, y, z],
          [g.length - axis, y, z],
        ],
        "COMPRESSION",
        horizontal.secondary.phi,
      );
      const main = y > back - t / 2 ? primary.main : opposite.opposite;
      for (const x of wallTiePositions(
        g.length,
        axis,
        main.spacing / 1000,
        0.5,
      ))
        tieWire(model, [x, y, z], [1, 0, 0]);
    }
    for (const end of [false, true])
      addPath(
        model,
        "U",
        uPoints(
          [end ? g.length - axis : axis, back - t / 2, z],
          [end ? -1 : 1, 0, 0],
          [0, 1, 0],
          Math.max(0.01, t - 2 * ah),
          Math.min(rule.returnLength, g.length - 2 * axis),
        ),
        "STIRRUPS",
        horizontal.secondary.phi,
        !rule.fitting,
      );
  }
  const xbars = wallBarPositions(g.length, axis, primary.main.spacing / 1000);
  // U caps tie both faces at the actual vertical bar positions.
  for (const x of xbars)
    addPath(
      model,
      "U",
      uPoints(
        [x, back - g.top / 2, H - axis],
        [0, 0, -1],
        [0, 1, 0],
        Math.max(0.01, g.top - 2 * axis),
        Math.min(rule.returnLength, g.height - 2 * axis),
      ),
      "STIRRUPS",
      m.detailing.phi,
      !rule.fitting,
    );
  const zties =
    levels.length > 1 && levels[1] - levels[0] <= rule.sy + 1e-9
      ? levels.filter(
          (_, i) =>
            i %
              Math.max(
                1,
                Math.floor(rule.sy / (levels[1] - levels[0]) + 1e-9),
              ) ===
            0,
        )
      : wallBarPositions(g.height, ah, rule.sy).map((z) => z + g.base);
  for (const z of zties) {
    const t = thickness(z);
    if (spec.required)
      for (const x of wallTiePositions(
        g.length,
        axis,
        primary.main.spacing / 1000,
        rule.sx,
      ))
        addPath(
          model,
          "E",
          pinPoints(
            [x, back - t + axis, z],
            [x, back - axis, z],
            [0, 0, 1],
            rule.phi,
          ),
          "STIRRUPS",
          rule.phi,
          !rule.fitting,
        );
    if (spec.dense)
      addPath(
        model,
        "C",
        [
          [axis, back - t + axis, z],
          [g.length - axis, back - t + axis, z],
          [g.length - axis, back - axis, z],
          [axis, back - axis, z],
          [axis, back - t + axis, z],
        ],
        "STIRRUPS",
        rule.phi,
        !rule.fitting,
      );
  }
  // Calculated zone/face envelopes retain reversed bending; no arbitrary distribution pitch.
  for (const [name, a, b, normalMark] of [
    ["Patin", 0, g.toe, "3"],
    ["Talon", back, B, "4"],
  ] as const) {
    const section = sections.find((s) => s.label === name);
    if (!section || b - a <= 2 * axis) continue;
    for (const upper of [false, true]) {
      const bars = face(name, upper),
        z = upper ? g.base - axis : axis;
      const mark = name === "Patin" ? (upper ? "3a" : "3") : upper ? "4" : "4a";
      const lbd = section.anchorage / 1000;
      const start = name === "Talon" ? Math.max(axis, a - lbd) : a + axis;
      const end = name === "Patin" ? Math.min(B - axis, b + lbd) : b - axis;
      const available = name === "Patin" ? B - axis - b : a - axis;
      for (const x of wallBarPositions(g.length, axis, bars.spacing / 1000))
        addPath(
          model,
          mark,
          [
            [x, start, z],
            [x, end, z],
          ],
          upper ? "COMPRESSION" : "STEEL",
          bars.phi,
          available < lbd,
        );
      const zs = upper
        ? z - m.detailing.phi / 1000
        : z + m.detailing.phi / 1000;
      for (const y of wallBarPositions(
        b - a,
        axis,
        section.secondary.spacing / 1000,
      ).map((v) => a + v)) {
        addPath(
          model,
          `${normalMark}H`,
          [
            [axis, y, zs],
            [g.length - axis, y, zs],
          ],
          "COMPRESSION",
          section.secondary.phi,
        );
        for (const x of wallTiePositions(
          g.length,
          axis,
          bars.spacing / 1000,
          0.5,
        ))
          tieWire(model, [x, y, zs], [1, 0, 0], [0, 1, 0]);
      }
      for (const x of wallBarPositions(g.length, axis, bars.spacing / 1000)) {
        const y = name === "Patin" ? axis : B - axis;
        addPath(
          model,
          "U",
          uPoints(
            [x, y, g.base / 2],
            [0, name === "Patin" ? 1 : -1, 0],
            [0, 0, 1],
            Math.max(0.01, g.base - 2 * axis),
            Math.min(rule.returnLength, b - a - 2 * axis),
          ),
          "STIRRUPS",
          bars.phi,
          rule.returnLength > b - a - 2 * axis,
        );
      }
    }
  }
  if (g.type === "counterfort") {
    const rib = sections.find((s) => s.label.startsWith("Contrefort ·"));
    for (let x = g.spacing / 2; x < g.length; x += g.spacing) {
      const a = Math.max(0, x - g.rib / 2),
        b = Math.min(g.length, x + g.rib / 2);
      for (const xx of [a, b])
        model.concrete.push([
          [xx, back, g.base],
          [xx, B, g.base],
          [xx, back, H],
          [xx, back, g.base],
        ]);
      for (const [y, z] of [
        [back, g.base],
        [B, g.base],
        [back, H],
      ])
        model.concrete.push([
          [a, y, z],
          [b, y, z],
        ]);
      if (!rib) continue;
      for (const dx of wallBarPositions(b - a, axis, rib.main.spacing / 1000)) {
        const xx = a + dx;
        addPath(
          model,
          "R",
          [
            [xx, back + axis, H - axis],
            [xx, B - axis, g.base + axis],
          ],
          "STEEL",
          rib.main.phi,
          true,
        );
        addPath(
          model,
          "R",
          [
            [xx, back + axis, g.base + axis],
            [xx, back + axis, H - axis],
          ],
          "COMPRESSION",
          rib.opposite.phi,
          true,
        );
      }
      const ribRules = transverseRules({
        ...spec,
        thickness: g.rib,
        phi: rib.links.phi_mm,
        required: rib.links.required,
        dense: rib.links.dense,
        verticalPhi: rib.main.phi,
        horizontalPhi: rib.secondary.phi,
        verticalSpacing: rib.main.spacing / 1000,
        horizontalSpacing: rib.secondary.spacing / 1000,
      });
      for (const zz of wallBarPositions(
        g.height,
        axis,
        rib.secondary.spacing / 1000,
      )) {
        const z = g.base + zz,
          yend = back + ((B - back) * (H - z)) / g.height;
        if (yend - back < 2 * axis) continue;
        for (const xx of [a + axis, b - axis])
          addPath(
            model,
            "RH",
            [
              [xx, back + axis, z],
              [xx, yend - axis, z],
            ],
            "COMPRESSION",
            rib.secondary.phi,
            true,
          );
        addPath(
          model,
          "VJ",
          [
            [a + axis, back - axis, z],
            [x, back + axis, z],
            [b - axis, back - axis, z],
          ],
          "STIRRUPS",
          6,
          true,
        );
      }
      for (const zz of wallBarPositions(g.height, axis, ribRules.sy)) {
        const z = g.base + zz,
          yend = back + ((B - back) * (H - z)) / g.height;
        if (yend - back < 2 * axis) continue;
        if (rib.links.required)
          for (const y of [back + axis, yend - axis])
            addPath(
              model,
              "ER",
              pinPoints(
                [a + axis, y, z],
                [b - axis, y, z],
                [0, 1, 0],
                ribRules.phi,
              ),
              "STIRRUPS",
              ribRules.phi,
              true,
            );
        if (rib.links.dense)
          addPath(
            model,
            "CR",
            [
              [a + axis, back + axis, z],
              [b - axis, back + axis, z],
              [b - axis, yend - axis, z],
              [a + axis, yend - axis, z],
              [a + axis, back + axis, z],
            ],
            "STIRRUPS",
            ribRules.phi,
            true,
          );
      }
    }
  }
  return model;
}
export function retainingDistributionData(m: RetainingModel, r: RCResult) {
  const g = m.geometry,
    { sections, primary, opposite, horizontal, face } = schedules(r);
  const axis =
    (m.detailing.cover +
      Math.max(...sections.map((s) => s.links?.offset_mm ?? 0)) +
      m.detailing.phi / 2) /
    1000;
  const along = (bars: any, length = g.length) => ({
    ...barDistribution(length, axis, bars.spacing / 1000),
    phi: bars.phi,
  });
  const zones = (
    [
      ["Patin", 0, g.toe, "3", "3a"],
      ["Talon", g.toe + g.stem, r.geo.width, "4a", "4"],
    ] as const
  ).flatMap(([name, start, end, lowerMark, upperMark]) => {
    const section = sections.find((s) => s.label === name);
    if (!section) return [];
    return [
      {
        name,
        start,
        end,
        lowerMark,
        upperMark,
        lower: along(face(name, false)),
        upper: along(face(name, true)),
        secondary: along(section.secondary, end - start),
        anchorage: section.anchorage / 1000,
      },
    ];
  });
  return {
    axis,
    primary: along(primary.main),
    opposite: along(opposite.opposite),
    horizontal: along(horizontal.secondary, g.height),
    zones,
  };
}
function foundationDistributionPlan(
  d: Pen,
  m: RetainingModel,
  r: RCResult,
  x: number,
  y: number,
  W: number,
  H: number,
  upper: boolean,
) {
  const g = m.geometry,
    B = r.geo.width,
    data = retainingDistributionData(m, r);
  const lengths = [g.toe, g.stem, g.heel],
    minimum: number[] = lengths.map((v, i) => (v > 0 ? (i === 1 ? 6 : 10) : 0)),
    spare = H - minimum.reduce((a, b) => a + b, 0),
    heights = lengths.map((v, i) => minimum[i] + (spare * v) / B);
  const yy = (v: number) => {
    let real = 0,
      paper = y;
    for (let i = 0; i < 3; i++) {
      if (lengths[i] && v <= real + lengths[i] + 1e-9)
        return paper + ((v - real) / lengths[i]) * heights[i];
      real += lengths[i];
      paper += heights[i];
    }
    return y + H;
  };
  d.text(
    x,
    y - 6,
    upper ? "SEMELLE · ACIERS SUPÉRIEURS" : "SEMELLE · ACIERS INFÉRIEURS",
    3,
  );
  d.rect(x, y, W, H);
  const bandA = yy(g.toe),
    bandB = yy(g.toe + g.stem);
  d.line(
    [
      [x, bandA],
      [x + W, bandA],
    ],
    "CONCRETE",
  );
  d.line(
    [
      [x, bandB],
      [x + W, bandB],
    ],
    "CONCRETE",
  );
  // Wall starter strip is distinct from both foundation layers.
  for (let u = 3; u < W - 2; u += 7) {
    if (u > W * 0.25 && u < W * 0.75) continue;
    d.line(
      [
        [x + u, bandA],
        [x + Math.min(W, u + 3), bandB],
      ],
      "DIMENSIONS",
    );
    for (const v of [bandA + 0.7, bandB - 0.7])
      d.circle(x + u, v, 0.28, "STEEL");
  }
  d.text(
    x + W / 2,
    (bandA + bandB) / 2,
    "Attentes A1 / A2",
    2.4,
    undefined,
    "center",
  );
  for (const z of data.zones) {
    const bars = upper ? z.upper : z.lower,
      mark = upper ? z.upperMark : z.lowerMark;
    const ya = yy(z.start),
      yb = yy(z.end),
      mid = (ya + yb) / 2;
    const begin =
      z.name === "Talon"
        ? Math.max(data.axis, z.start - z.anchorage)
        : z.start + data.axis;
    const end =
      z.name === "Patin"
        ? Math.min(B - data.axis, z.end + z.anchorage)
        : z.end - data.axis;
    for (const u of [4, 8, W - 8, W - 4])
      d.line(
        [
          [x + u, yy(begin)],
          [x + u, yy(end)],
        ],
        upper ? "COMPRESSION" : "STEEL",
      );
    for (const v of [ya + 1, yb - 1])
      d.line(
        [
          [x + 1, v],
          [x + W - 1, v],
        ],
        "COMPRESSION",
      );
    doubleArrow(d, [x + 12, mid], [x + W - 12, mid]);
    doubleArrow(d, [x + W - 11, ya + 1], [x + W - 11, yb - 1], "COMPRESSION");
    d.text(
      x + W / 2,
      mid - 2.6,
      quantity(`${z.name} ${f(z.end - z.start)} m · ${mark}`, bars, bars.phi),
      2.5,
      undefined,
      "center",
    );
    d.text(
      x + W / 2,
      mid + 2.6,
      quantity(
        mark.startsWith("3") ? "3H filants" : "4H filants",
        z.secondary,
        z.secondary.phi,
      ),
      2.5,
      undefined,
      "center",
    );
    d.line(
      [
        [x + 4, ya + 1],
        [x + 4, Math.min(yb - 1, ya + 5)],
      ],
      "STIRRUPS",
    );
    drawTieWire(d, x + 4, ya + 1);
  }
  d.text(
    x + W / 2,
    y + H + 4,
    `L = ${f(g.length)} m · B = ${f(B)} m · sans échelle`,
    2.4,
    undefined,
    "center",
  );
}
export function retainingReinforcementPlan(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
) {
  const g = m.geometry,
    data = retainingDistributionData(m, r),
    { sections, horizontal } = schedules(r),
    spec = retainingTransverseDetail(m, r),
    rule = transverseRules(spec);
  const d = schematicSheet(
    "Mur de soutènement · répartition des armatures",
    "MS-01",
    { project, author, date: new Date(date).toLocaleDateString("fr-FR") },
  );
  const p = data.primary,
    o = data.opposite;
  distributionPlate(d, {
    title: "VOILE · RÉPARTITION LONGITUDINALE",
    length: g.length,
    height: g.height,
    x: 40,
    y: 44,
    width: 132,
    altitudes: true,
    faceTitles: ["1 · REMBLAI", "2 · AVAL"],
    heightOnPaper: 50,
    rows: [0, 1 / 3, 0.5, 2 / 3].map((t) => ({
      z: t * g.height,
      upper: quantity("1", p, p.phi),
      lower: "",
      right: quantity("2", o, o.phi),
    })),
    horizontal: `H · ${data.horizontal.count} lits HA${horizontal.secondary.phi}/face · ${distributionSpacing(data.horizontal).text}`,
    pins: spec.required,
    dense: spec.dense,
  });
  d.text(
    18,
    105,
    "z depuis le dessus de semelle · repères répétés : mêmes filants sur toute la hauteur.",
    2.5,
  );
  d.text(
    18,
    110,
    "A1 = attentes face remblai (repère 1) · A2 = attentes face aval (repère 2).",
    2.5,
  );
  // A transverse module suffices: its profile does not depend on the full length.
  const local = {
    ...m,
    geometry: { ...g, length: Math.min(g.length, Math.max(1, g.spacing)) },
  };
  const cage = retainingReinforcementModel(local, r);
  const profile = transverseProfile(d, cage, {
    x: 205,
    y: 35,
    width: 76,
    height: 76,
  });
  const back = g.toe + g.stem;
  for (const [id, Y] of [
    ["1", back - data.axis],
    ["2", back - (g.stem + (g.top - g.stem) * 0.8) + data.axis],
  ] as const) {
    const a = profile.p([0, Y, g.base + g.height * 0.8]);
    d.text(
      a[0] + (id === "1" ? 3 : -3),
      a[1] - 1,
      id,
      2.8,
      undefined,
      id === "1" ? "left" : "right",
    );
  }
  foundationDistributionPlan(d, m, r, 18, 123, 86, 43, false);
  foundationDistributionPlan(d, m, r, 113, 123, 86, 43, true);
  const rib = sections.find((s) => s.label.startsWith("Contrefort ·"));
  const legend = [
    `Voile : ${p.count + o.count} verticales au total`,
    `A1 : ${p.count} HA${p.phi} · A2 : ${o.count} HA${o.phi}`,
    `U · rives / tête HA${m.detailing.phi}`,
    `Retour U ≥ ${f(rule.returnLength)} m`,
    spec.required
      ? `E · HA${rule.phi} · x ≤ ${spacingNumber(rule.sx * 100)} cm`
      : "E · épingles courantes dispensées",
    ...(spec.required ? [`E · z ≤ ${spacingNumber(rule.sy * 100)} cm`] : []),
    ...(spec.dense
      ? [`C · HA${rule.phi} · z ≤ ${spacingNumber(rule.sy * 100)} cm`]
      : []),
    "L · ligatures aux croisements",
    ...(rib
      ? [
          `${Math.max(0, Math.ceil(g.length / g.spacing - 0.5))} contreforts · e = ${f(g.spacing)} m`,
          `R / RH · HA${rib.main.phi} / HA${rib.secondary.phi}`,
        ]
      : []),
    `Enrobage : ${f(m.detailing.cover)} mm`,
    "Effectifs par nappe / par face indiquée",
    "Pas : maximum (≤) ou valeur arrondie (≈)",
    "Filants : débit et jonctions à détailler",
    "Pointillés : nœuds / ancrages à justifier",
  ];
  legend.forEach((text, i) =>
    d.text(
      207,
      121 + i * Math.min(3.7, 50 / Math.max(1, legend.length - 1)),
      text,
      2.5,
    ),
  );
  return d.plan;
}

export function retainingTransverseDetail(
  m: RetainingModel,
  r: RCResult,
): TransverseDetail {
  const sections = (r.reinforcement.sections as any[]).filter((s) =>
    s.label.startsWith("Voile ·"),
  );
  return {
    phi: Math.max(...sections.map((s) => s.links?.phi_mm ?? 6)),
    verticalPhi: m.detailing.phi,
    horizontalPhi: m.detailing.phi,
    required: sections.some((s) => s.links?.required),
    dense: sections.some((s) => s.links?.dense),
    thickness: m.geometry.top,
    cover: ["t", "l"].includes(m.geometry.type)
      ? (m.detailing.coverStem ?? m.detailing.cover)
      : m.detailing.cover,
    verticalSpacing: Math.min(...sections.map((s) => s.main.spacing)) / 1000,
    horizontalSpacing: schedules(r).horizontal.secondary.spacing / 1000,
    fck: m.materials.fck,
    fyk: m.materials.fyk,
  };
}
