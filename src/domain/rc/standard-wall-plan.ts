import type { RCWallModel, RCTieModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import { drawing, type PlanMetadata, type RCPlan } from "./plans";
import {
  wallDistributionGroups,
  wallLocationPlan,
  wallReinforcementModel,
  wallTransverseDetail,
} from "./wall-plans";
import { distributionPlate, doubleArrow, type Pen } from "./distribution-plan";
import { transverseRules } from "./transverse-details";
import {
  standardPlanPairs,
  copyPlanView,
  markCircle,
  planDecimal as f,
  integerSpacing,
  type ScheduleBar,
} from "./standard-plan";

export function standardWallPlans(
  m: RCWallModel,
  r: RCResult,
  meta: PlanMetadata,
): RCPlan[] {
  if (r.kind !== "rc-wall" || !r.reinforcement)
    throw Error("Calcul de voile actualisé nécessaire pour établir le plan.");
  const data = wallDistributionGroups(m, r),
    s = r.reinforcement,
    spec = wallTransverseDetail(m, r),
    rule = transverseRules(spec),
    model = wallReinforcementModel(m, r);
  const batches = [
    { parts: [{ ids: [0], part: data.main }, ...data.groups.slice(0, 1)] },
    ...data.groups.slice(1).map((g) => ({ parts: [g] })),
  ];
  const out: RCPlan[] = [];
  batches.forEach((batch, index) => {
    const allowed = new Set(batch.parts.flatMap((p) => p.ids));
    const groups = new Map<
      string,
      { mark: string; paths: typeof model.steel }
    >();
    for (const path of model.steel) {
      if (
        !path.phi ||
        ["VJ", "L"].includes(path.mark) ||
        path.id.includes("wire")
      )
        continue;
      const id = path.element ?? 0;
      if (!allowed.has(id)) continue;
      const local = path.mark.replace(/^R\d+/, "");
      const part = batch.parts.find((p) => p.ids.includes(id))!;
      const prefix = part.ids[0] === 0 ? "" : `R${part.ids[0]}`;
      const key = prefix + local;
      if (!groups.has(key)) groups.set(key, { mark: key, paths: [] });
      groups.get(key)!.paths.push(path);
    }
    const rows: ScheduleBar[] = [];
    for (const { mark, paths } of groups.values()) {
      const first = paths[0],
        plain = /[VH]$/.test(mark),
        length = plain
          ? first.points
              .slice(1)
              .reduce(
                (v, p, i) =>
                  v + Math.hypot(...p.map((c, j) => c - first.points[i][j])),
                0,
              )
          : null;
      const local = mark.replace(/^R\d+/, ""),
        part = batch.parts.find((p) =>
          mark.startsWith("R")
            ? p.ids.includes(Number(mark.match(/^R(\d+)/)![1]))
            : p.ids[0] === 0,
        )!;
      const distribution =
        local === "V" ? part.part.vertical : part.part.horizontal;
      rows.push({
        mark,
        role: `${mark.startsWith("R") ? `Raidisseurs ${part.ids.map((id) => `R${id}`).join(",")}` : "Voile"} · ${{ V: "verticales", H: "horizontales", U: "U de rive", E: "épingles", C: "cadres" }[local] || local}${plain ? " hors nœuds" : " à détailler"}`,
        phi: first.phi!,
        count: paths.length,
        length,
        spacing:
          local === "V" || local === "H"
            ? integerSpacing(distribution.pitch, distribution.maximumPitch)
            : local === "E" || local === "C"
              ? integerSpacing(rule.sy, rule.sy)
              : "—",
        points: plain
          ? [
              [0, 0],
              [length!, 0],
            ]
          : (() => {
              const axes = [0, 1, 2].sort(
                (a, b) =>
                  Math.max(...first.points.map((p) => p[b])) -
                  Math.min(...first.points.map((p) => p[b])) -
                  (Math.max(...first.points.map((p) => p[a])) -
                    Math.min(...first.points.map((p) => p[a]))),
              );
              return first.points.map(
                (p) => [p[axes[0]], p[axes[1]]] as [number, number],
              );
            })(),
      });
    }
    out.push(
      ...standardPlanPairs(
        "Voile et raidisseurs · ferraillage",
        index === 0
          ? data.groups.length
            ? "BA-VE"
            : "BA-V01"
          : `BA-VR${String(index + 1).padStart(2, "0")}`,
        meta,
        rows,
        `Quantités pour les éléments repérés · acier fyk ${m.materials.fyk} MPa`,
        [
          `Enrobage nominal ${m.detailing.cnom_mm} mm ; béton fck ${m.materials.fck} MPa. V/H : deux faces.`,
          "Les plaques ont une longueur schématique ; les cotes et quantités sont réelles. Flèches perpendiculaires aux barres.",
          "Les longueurs V/H sont celles du corps de l’élément, hors ancrages et recouvrements. Masse partielle.",
          "U : rives ; E : épingles ; C : cadres si requis. Débit, cintrage et jonctions VJ à justifier ; masse des maintiens non comprise.",
          "Ligatures aux croisements. Durabilité, nœuds et dispositions à confirmer avant exécution.",
          ...(rule.fitting
            ? []
            : [
                "Encombrement des maintiens transversal : à reprendre avant exécution.",
              ]),
        ],
        (d) => {
          d.text(16, 17, "RÉPARTITION DES ARMATURES ET REPÉRAGE", 3.4);
          batch.parts.forEach((p, i) => {
            const prefix = p.ids[0] === 0 ? "" : `R${p.ids[0]}`,
              name =
                p.ids[0] === 0
                  ? "VOILE PRINCIPAL"
                  : `RAIDISSEURS ${p.ids.map((n) => `R${n}`).join(", ")} · PAR RAIDISSEUR`;
            const x = 25 + i * 139;
            const start = d.plan.items.length;
            distributionPlate(d, {
              title: name,
              length: p.part.length,
              height: p.part.height,
              x,
              y: 40,
              width: 116,
              heightOnPaper: 43,
              joint: p.part.joint,
              rows: [
                {
                  z: p.part.height / 2,
                  upper: `${2 * p.part.vertical.count} HA${s.phi_mm} (${p.part.vertical.count}/face)`,
                  lower: `e ${integerSpacing(p.part.vertical.pitch, p.part.vertical.maximumPitch)} cm`,
                },
              ],
              horizontal: `${p.part.horizontal.count} lits HA${s.horizontalPhi_mm}/face · e ${integerSpacing(p.part.horizontal.pitch, p.part.horizontal.maximumPitch)} cm`,
              pins: spec.required,
              dense: spec.dense,
            });
            for (const item of d.plan.items.slice(start)) {
              if (item.kind === "text" && item.text === "VJ") item.y += 3;
              if (item.kind === "line" && item.dash && item.points.length === 3)
                item.points = item.points.map(([x, y]) => [x, y + 3]);
            }
            const labels = d.plan.items
              .slice(start)
              .filter((p) => p.kind === "text" && ["U", "H"].includes(p.text));
            d.plan.items.splice(
              0,
              d.plan.items.length,
              ...d.plan.items.filter((p) => !labels.includes(p)),
            );
            for (const p of labels)
              if (p.kind === "text")
                markCircle(d, prefix + p.text, p.x, p.y, 2.4);
            markCircle(d, prefix + "V", x + 17, 55, 2.8);
            [
              "U",
              ...(spec.required ? ["E"] : []),
              ...(spec.dense ? ["C"] : []),
            ].forEach((mark, j) =>
              markCircle(d, prefix + mark, x + 13 + j * 12, 90, 2.8),
            );
          });
          // Existing union section retains all intersections and stiffener identifiers.
          const location = drawing("", "", "", meta);
          wallLocationPlan(location, m, r);
          copyPlanView(
            d,
            location.plan,
            (p) =>
              p.kind === "text"
                ? p.y >= 118 && p.y <= 162
                : p.kind === "circle"
                  ? p.y >= 128 && p.y <= 162
                  : p.points.every((v) => v[1] >= 128 && v[1] <= 162),
            0,
            -20,
          );
        },
        "Plaques sans échelle · coupe cotée",
      ),
    );
  });
  return out;
}

export function tiePlans(
  m: RCTieModel,
  r: RCResult,
  meta: PlanMetadata,
): RCPlan[] {
  if (r.kind !== "rc-tie" || !r.reinforcement)
    throw Error(
      "Calcul de chaînage actualisé nécessaire pour établir le plan.",
    );
  const g = m.geometry,
    s = r.reinforcement,
    c = m.detailing.cnom_mm / 1000,
    pt = m.detailing.linkPhi_mm;
  const rows: ScheduleBar[] = [
    {
      mark: "L",
      role: "Filants · hors nœuds et recouvrements",
      count: s.n,
      phi: s.phi_mm,
      length: g.length_m,
    },
    {
      mark: "C",
      role: "Cadres de maintien · à dimensionner",
      count: null,
      phi: pt,
      length: null,
    },
  ];
  return standardPlanPairs(
    `Chaînage ${m.role} · ferraillage`,
    "BA-CH",
    meta,
    rows,
    `Quantités pour un chaînage de ${f(g.length_m)} m · acier fyk ${m.materials.fyk} MPa`,
    [
      `Béton fck ${m.materials.fck} MPa ; enrobage nominal ${m.detailing.cnom_mm} mm. Filants ${s.n} HA${s.phi_mm}.`,
      `Ancrage indicatif lbd = ${f(r.anchorage.lbd_m)} m ; place disponible dans les nœuds à justifier.`,
      "Filants : longueur du corps seul, hors ancrages et recouvrements ; débit final à compléter, masse partielle.",
      "Cadres représentés schématiquement : pas, nombre, crochets et confinement à dimensionner avant établissement du débit.",
      "Continuité, durabilité et assemblages à confirmer avant exécution. Hors séisme, flexion et effort tranchant.",
    ],
    (d) => {
      d.text(16, 17, "ÉLÉVATION ET COUPE DU CHAÎNAGE", 3.4);
      const x = 26,
        y = 43,
        w = 151,
        h = 28;
      d.rect(x, y, w, h);
      for (const yy of [y + 5, y + h - 5])
        d.line(
          [
            [x + 2, yy],
            [x + w - 2, yy],
          ],
          "STEEL",
        );
      for (const xx of [x + 8, x + 17, x + w - 17, x + w - 8])
        d.line(
          [
            [xx, y + 3],
            [xx, y + h - 3],
          ],
          "STIRRUPS",
          true,
        );
      d.line(
        [
          [x + w / 2 - 3, y - 1],
          [x + w / 2 - 1, y + 1],
          [x + w / 2 + 1, y - 1],
          [x + w / 2 + 3, y + 1],
        ],
        "CONCRETE",
      );
      doubleArrow(d, [x, y + h + 10], [x + w, y + h + 10]);
      d.text(
        x + w / 2,
        y + h + 16,
        `L = ${f(g.length_m)} m · longueur schématique`,
        2.5,
        undefined,
        "center",
      );
      markCircle(d, "L", 32, 31);
      d.text(39, 31, `${s.n} HA${s.phi_mm}`, 2.5);
      markCircle(d, "C", 105, 31);
      d.text(112, 31, "Maintien à détailler", 2.5);
      const k = Math.min(44 / g.b_m, 44 / g.h_m),
        cx = 238,
        cy = 65,
        b = g.b_m * k,
        hh = g.h_m * k;
      d.rect(cx - b / 2, cy - hh / 2, b, hh);
      d.rect(
        cx - b / 2 + c * k,
        cy - hh / 2 + c * k,
        b - 2 * c * k,
        hh - 2 * c * k,
        "STIRRUPS",
      );
      const a = ((m.detailing.cnom_mm + pt + s.phi_mm / 2) / 1000) * k,
        per = s.n / 2;
      for (let j = 0; j < per; j++)
        for (const yy of [-hh / 2 + a, hh / 2 - a])
          d.circle(
            cx + (per === 1 ? 0 : -b / 2 + a + (j * (b - 2 * a)) / (per - 1)),
            cy + yy,
            0.6,
            "STEEL",
          );
      d.text(
        cx,
        cy + hh / 2 + 8,
        `b ${f(g.b_m)} m × h ${f(g.h_m)} m`,
        2.5,
        undefined,
        "center",
      );
      d.text(
        cx,
        cy - hh / 2 - 8,
        "COUPE · cotes réelles",
        2.5,
        undefined,
        "center",
      );
      d.text(
        16,
        120,
        "C : dessin indicatif de maintien ; implantation structurale à compléter.",
        2.5,
      );
    },
    "Élévation schématique · coupe cotée",
  );
}
