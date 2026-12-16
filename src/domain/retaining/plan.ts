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
  orthographicPlan,
  pinPoints,
  tieWire,
  uPoints,
  type OrthographicModel,
  type Point3,
} from "../rc/orthographic-plan";
import { reportNumber as f } from "../report-format";

function schedules(r: RCResult) {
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
export function retainingReinforcementPlan(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
) {
  const { sections, primary, opposite, horizontal, face } = schedules(r);
  const spec = retainingTransverseDetail(m, r),
    rule = transverseRules(spec);
  const steel = (mark: string, bars: any) =>
    `${mark} · HA${bars.phi} / ${f(bars.spacing / 10)} cm`;
  const foundation = [];
  for (const [name, marks] of [
    ["Patin", ["3 inf.", "3a sup."]],
    ["Talon", ["4a inf.", "4 sup."]],
  ] as const)
    if (sections.some((s) => s.label === name))
      for (const upper of [false, true])
        foundation.push(
          `${name} ${steel(marks[upper ? 1 : 0], face(name, upper))}`,
        );
  const cage = retainingReinforcementModel(m, r),
    rib = sections.find((s) => s.label.startsWith("Contrefort ·"));
  return orthographicPlan(
    cage,
    "Mur de soutènement · ferraillage complet",
    "MS-01",
    { project, author, date: new Date(date).toLocaleDateString("fr-FR") },
    [
      steel("1 remblai", primary.main),
      steel("2 aval", opposite.opposite),
      steel("H par face", horizontal.secondary),
      ...foundation,
      ...sections
        .filter((s) => s.label === "Patin" || s.label === "Talon")
        .map((s) =>
          steel(
            s.label === "Patin" ? "3H répartition" : "4H répartition",
            s.secondary,
          ),
        ),
      ...(rib
        ? [
            steel("R contreforts", rib.main),
            steel("RH répartition", rib.secondary),
          ]
        : []),
      `U · tête et rives, retour ≥ ${f(rule.returnLength)} m`,
      ...(spec.required
        ? [
            `E · HA${rule.phi}, x/z ≤ ${f(rule.sx * 100)}/${f(rule.sy * 100)} cm`,
          ]
        : ["E / C · maintien courant dispensé"]),
      ...(spec.dense ? [`C · HA${rule.phi}, z ≤ ${f(rule.sy * 100)} cm`] : []),
      ...(cage.steel.some((p) => p.mark === "ER")
        ? [`ER · épingles contreforts HA${rib.links.phi_mm}`]
        : []),
      ...(cage.steel.some((p) => p.mark === "CR")
        ? [`CR · cadres contreforts HA${rib.links.phi_mm}`]
        : []),
      "L · ligatures aux croisements des nappes",
      `Enrobage extérieur : ${f(m.detailing.cover)} mm`,
      "Pointillés : ancrages / nœuds à justifier",
      ...(!rule.fitting ? ["Encombrement transversal à reprendre"] : []),
    ],
  );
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
    cover: m.detailing.cover,
    verticalSpacing: Math.min(...sections.map((s) => s.main.spacing)) / 1000,
    horizontalSpacing: schedules(r).horizontal.secondary.spacing / 1000,
    fck: m.materials.fck,
    fyk: m.materials.fyk,
  };
}
