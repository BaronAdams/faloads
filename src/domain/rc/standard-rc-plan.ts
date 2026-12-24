import { isBentAnchorage, beamEndShapeName } from "./bending";
import { beamSpanGeometry } from "./beam-geometry";
import {
  type RCPlan,
  type PlanMetadata,
  scaleFor,
  section,
  legacyRcPlans,
} from "./plans";
import type { RCModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { beamBarPath, beamBarSegments, linkPaths } from "./bending";
import { columnStirrups } from "./visual-data";
import { stirrupRows } from "./plan-data";
import { doubleArrow, type Pen } from "./distribution-plan";
import {
  standardPlanPairs,
  standardSheet,
  copyPlanView,
  markCircle,
  integerSpacing,
  planDecimal as f,
  type ScheduleBar,
} from "./standard-plan";

function callout(
  d: Pen,
  mark: string,
  x: number,
  y: number,
  target: [number, number],
) {
  const side = target[0] < x ? -1 : 1;
  d.line([target, [x + side * 5, y], [x + side * 3.2, y]], "DIMENSIONS");
  markCircle(d, mark, x, y);
}
const materialNotes = (m: RCModel) => [
  `Enrobage nominal ${m.detailing.cnom_mm} mm ; acier fyk = ${m.materials.fyk} MPa ; béton fck = ${m.materials.fck} MPa.`,
  "Repères cerclés : nomenclature sur la feuille suivante. Rouge : traction ; bleu : compression / montage ; noir : cadres.",
  "Espacements : maximum entier compatible avec le calcul ; sinon pas réel au dixième (≈). Cadres communs comptés une seule fois.",
];
export function standardRCPlans(
  m: RCModel,
  r: RCResult,
  supplied: PlanMetadata,
): RCPlan[] {
  const t = m.documentation?.titleBlock;
  const meta = {
    ...supplied,
    project: t?.projectTitle?.trim() || supplied.project,
    author: t?.drawnBy?.trim() || supplied.author,
    date: t?.date?.trim() || supplied.date,
    revision: t?.revision || supplied.revision,
    organization: t?.organization,
    checkedBy: t?.checkedBy,
    projectReference: t?.projectReference,
    sheetOverrides: t?.sheets,
  };
  let plans: RCPlan[] = [];
  if (m.kind === "rc-column") {
    const lay = r.reinforcement.layout,
      H = m.geometry.l_m,
      b = (m.section.type === "circ" ? m.section.a_cm : m.section.b_cm) * 10;
    const rows: ScheduleBar[] = [
      {
        mark: "L1",
        role: "Filants · hors nœuds",
        count: lay.mixed ? 4 : lay.n,
        phi: lay.phi,
        length: H,
      },
      ...(lay.mixed && lay.n > 4
        ? [
            {
              mark: "L2",
              role: "Filants intermédiaires · hors nœuds",
              count: lay.n - 4,
              phi: lay.phi_i,
              length: H,
            },
          ]
        : []),
    ];
    const positions = columnStirrups(m, r),
      zones = stirrupRows(positions, m.detailing.phi_t_mm);
    zones.forEach((z) =>
      rows.push({
        mark: z.id,
        role: `Cadres · z ${f(z.start / 1000)} à ${f(z.end / 1000)} m`,
        count: z.count,
        phi: z.phi,
        spacing: integerSpacing(z.spacing / 1000, z.spacing / 1000),
        length: null,
      }),
    );
    const pins = (lay.pins_b?.length || 0) + (lay.pins_h?.length || 0);
    if (pins)
      rows.push({
        mark: "E",
        role: "Épingles à deux crochets 135°",
        count: pins * positions.length,
        phi: m.detailing.phi_t_mm,
        length: null,
      });
    const s = scaleFor(H * 1000, 100);
    plans = standardPlanPairs(
      "Poteau · plan de ferraillage",
      "BA-P01",
      meta,
      rows,
      `Quantités pour un poteau · acier fyk ${m.materials.fyk} MPa`,
      [
        ...materialNotes(m),
        "L1/L2 : longueur du fût seul. Ancrages dans les nœuds et débit des cadres/épingles à définir ; masse partielle.",
        ...(r.reinforcement.lap
          ? [
              `Recouvrement indicatif l0 = ${f(r.reinforcement.lap.l0_cm / 100)} m ; position et continuité à confirmer.`,
            ]
          : []),
        "Cadre général et épingles à crochets 135° vers le cœur du béton ; retours retenus max(10φ ; 75 mm). Les barres non tenues doivent rester à 150 mm au plus d’une barre tenue. Confinement, nœuds et débit à justifier.",
      ],
      (d) => {
        d.text(16, 17, "ÉLÉVATION ET COUPE DU POTEAU", 3.4);
        const x = 72,
          y = 30,
          hh = (H * 1000) / s,
          ww = b / s;
        d.rect(x, y, ww, hh);
        for (const a of [lay.e_mm, b - lay.e_mm])
          d.line(
            [
              [x + a / s, y],
              [x + a / s, y + hh],
            ],
            "STEEL",
          );
        positions.forEach((z) =>
          d.line(
            [
              [x + m.detailing.cnom_mm / s, y + hh - (z * 1000) / s],
              [x + ww - m.detailing.cnom_mm / s, y + hh - (z * 1000) / s],
            ],
            "STIRRUPS",
          ),
        );
        doubleArrow(d, [x - 20, y], [x - 20, y + hh]);
        d.text(16, y + hh / 2, `H = ${f(H)} m`, 2.5);
        callout(d, "L1", 28, 34, [x + lay.e_mm / s, 40]);
        if (lay.mixed) callout(d, "L2", 28, 47, [x + ww - lay.e_mm / s, 49]);
        zones
          .slice(0, 8)
          .reverse()
          .forEach((z, i) => {
            const yy = 30 + i * 12;
            callout(d, z.id, 125, yy, [
              x + ww,
              y + hh - (z.start + z.end) / 2 / s,
            ]);
            d.text(
              132,
              yy,
              `${z.count} cadres · ${integerSpacing(z.spacing / 1000, z.spacing / 1000)} cm`,
              2.3,
            );
          });
        section(d, m, r, null, 232, 69);
        if (pins) {
          markCircle(d, "E", 220, 117);
          d.text(227, 117, `${pins} épingle(s) / niveau`, 2.3);
        }
        d.text(
          16,
          139,
          `Élévation 1:${s} · implantation réelle des cadres · hauteurs en m`,
          2.4,
        );
      },
      `Élévation 1:${s} · coupe cotée`,
    );
  } else {
    m.spans.forEach((span, i) => {
      const groups = r.bars[i],
        L = r.effective_lengths_m[i],
        h = m.section.h_cm * 10,
        rows: ScheduleBar[] = [];
      for (const [nappe, prefix] of [
        ["bottom", "B"],
        ["top", "H"],
      ] as const)
        groups[nappe].groups.forEach((g: any, j: number) => {
          const path = beamBarPath(
            g,
            nappe === "bottom",
            h,
            m.detailing.cnom_mm + m.detailing.phi_t_mm + g.phi_mm / 2,
          );
          rows.push({
            mark: `${prefix}${j + 1}`,
            role: `${nappe === "bottom" ? "Nappe inférieure" : "Nappe supérieure"} · x ${f(g.start_m)} à ${f(g.end_m)} m`,
            count: g.count,
            phi: g.phi_mm,
            length: g.length_m,
            points: path.map(([x, y]) => [x, y / 1000]),
            dimensions: [g.length_m],
            mandrel: Math.max(
              ...Object.values(g.end_details ?? {}).map(
                (e: any) => e.mandrel_mm ?? 0,
              ),
            ),
          });
        });
      const zones = stirrupRows(r.shear[i].positions_m, m.detailing.phi_t_mm),
        link = r.stirrup_detail;
      const b = m.section.bw_cm * 10,
        c = m.detailing.cnom_mm,
        pt = m.detailing.phi_t_mm;
      const w = b - 2 * c - pt,
        hh = h - 2 * c - pt,
        rad = link ? (link.mandrel_mm + pt) / 2 : 0;
      const linkLength = link
        ? (2 * (w + hh - 4 * rad) +
            (((270 + 2 * link.angle_deg) * Math.PI) / 180) * rad +
            2 * link.tail_mm) /
          1000
        : null;
      const paths = link
        ? linkPaths(b, h, c, pt, link.mandrel_mm, link.tail_mm, link.angle_deg)
        : [];
      zones.forEach((z) =>
        rows.push({
          mark: z.id,
          role: `Cadres · x ${f(z.start / 1000)} à ${f(z.end / 1000)} m`,
          count: z.count,
          phi: pt,
          spacing: integerSpacing(z.spacing / 1000, z.spacing / 1000),
          length: m.detailing.branches === 2 ? linkLength : null,
          points: paths[0]?.map(([x, y]) => [x / 1000, y / 1000]),
          dimensions: [w / 1000, hh / 1000],
          mandrel: link?.mandrel_mm,
        }),
      );
      const allPaths = (["bottom", "top"] as const).flatMap((n) =>
        groups[n].groups.flatMap((g: any) =>
          beamBarPath(g, n === "bottom", h, c + pt + g.phi_mm / 2),
        ),
      );
      const physical = beamSpanGeometry(m, i, L);
      const minX = Math.min(physical.leftEdge, ...allPaths.map((p) => p[0])),
        maxX = Math.max(physical.rightEdge, ...allPaths.map((p) => p[0]));
      const s = scaleFor((maxX - minX) * 1000, 235);
      plans.push(
        ...standardPlanPairs(
          `${span.name} · plan de ferraillage`,
          `BA-B${String(i + 1).padStart(2, "0")}`,
          meta,
          rows,
          `Quantités pour ${span.name} · acier fyk ${m.materials.fyk} MPa`,
          [
            ...materialNotes(m),
            "Longitudinales : développés et ancrages calculés, cotes à l’axe. Les formes cotées représentent la géométrie physique.",
            `${link ? `Cadres : crochets ${link.angle_deg}°, retours ${f(link.tail_mm / 1000)} m, mandrin ${link.mandrel_mm} mm.` : "Cadres : crochets à préciser."}${m.detailing.branches > 2 ? " Compléments multibranches : débit à définir, masse partielle." : ""}`,
            r.torsion?.active
              ? "Torsion : compléments longitudinaux et cadres V+T à détailler avant exécution."
              : "Nœuds, continuité, recouvrements et durabilité à confirmer avant exécution.",
          ],
          (d, shown) => {
            d.text(16, 17, "ÉLÉVATION ET COUPE DE LA TRAVÉE", 3.4);
            const x = 20 - (minX * 1000) / s,
              y = 39,
              py = (v: number) => y + v / s,
              px = (v: number) => x + (v * 1000) / s;
            d.rect(
              px(physical.leftEdge),
              y,
              ((physical.rightEdge - physical.leftEdge) * 1000) / s,
              h / s,
            );
            for (const [j, z] of [
              [i, physical.leftAxis],
              [i + 1, physical.rightAxis],
            ])
              d.rect(
                px(z - m.supports[j].width_m / 2),
                y - 3,
                (m.supports[j].width_m * 1000) / s,
                h / s + 6,
                "DIMENSIONS",
              );
            r.shear[i].positions_m.forEach((z: number) =>
              d.line(
                [
                  [px(z), py(c)],
                  [px(z), py(h - c)],
                ],
                "STIRRUPS",
              ),
            );
            for (const [nappe, prefix] of [
              ["bottom", "B"],
              ["top", "H"],
            ] as const)
              groups[nappe].groups.forEach((g: any, j: number) => {
                const mark = `${prefix}${j + 1}`;
                if (!shown.some((v) => v.mark === mark)) return;
                for (const seg of beamBarSegments(
                  r,
                  i,
                  nappe,
                  g,
                  h,
                  c + pt + g.phi_mm / 2,
                ))
                  d.line(
                    seg.points.map(([xx, yy]) => [px(xx), py(yy)]),
                    seg.layer,
                  );
              });
            doubleArrow(d, [px(0), py(h) + 8], [px(L), py(h) + 8]);
            d.text(
              (px(0) + px(L)) / 2,
              py(h) + 13,
              `leff = ${f(L)} m · ln = ${f(span.ln_m)} m`,
              2.5,
              undefined,
              "center",
            );
            shown
              .filter((v) => /^[BH]/.test(v.mark))
              .forEach((b, j) => {
                const col = j % 2,
                  row = Math.floor(j / 2);
                markCircle(d, b.mark, 20 + col * 88, 83 + row * 9);
                d.text(
                  26 + col * 88,
                  83 + row * 9,
                  `${b.count} HA${b.phi} · L ${f(b.length!)} m`,
                  2.4,
                );
              });
            const hooks = (["bottom", "top"] as const).flatMap((nappe) =>
              groups[nappe].groups.flatMap((g: any, j: number) =>
                Object.values(g.end_details ?? {})
                  .filter((e: any) => isBentAnchorage(e))
                  .map((e: any) => ({
                    e,
                    mark: `${nappe === "bottom" ? "B" : "H"}${j + 1}`,
                  })),
              ),
            );
            const hook = hooks.find((v) =>
              shown.some((row) => row.mark === v.mark),
            );
            if (hook) {
              const e = hook.e,
                ds = scaleFor(Math.max(e.extension_mm, e.rise_mm), 22);
              d.line(
                e.points_mm.map(([xx, yy]: [number, number]) => [
                  24 + xx / ds,
                  110 + yy / ds,
                ]),
                "TENSION",
              );
              markCircle(d, hook.mark, 18, 106, 2.8);
              d.text(
                65,
                111,
                `${hook.mark} · ${beamEndShapeName(e)} · 1:${ds}`,
                2.4,
              );
              d.text(
                65,
                117,
                `Mandrin intérieur ${e.mandrel_mm} mm · lbd ${f(e.lbd_mm / 1000)} m`,
                2.3,
              );
              d.text(
                65,
                123,
                `Retour droit ${f(e.tail_mm / 1000)} m · projection ${f(e.extension_mm / 1000)} m`,
                2.3,
              );
              d.text(
                65,
                129,
                `Hauteur à l’axe ${f(e.rise_mm / 1000)} m · développés par repère sur la nomenclature`,
                2.1,
              );
            }
            section(d, m, r, r.spans[i], 249, 105);
            const z = shown.find((v) => /^T/.test(v.mark));
            if (z) {
              callout(d, z.mark, 186, 78, [px(L / 2), py(h / 2)]);
              d.text(193, 78, "Cadres : zones dans la nomenclature", 2.1);
            }
            d.text(
              16,
              139,
              `Élévation 1:${s} · épures d’arrêt et vérification des ancrages : voir les résultats de calcul`,
              2.3,
            );
          },
          `Élévation 1:${s} · coupe cotée`,
        ),
      );
    });
  }
  return plans.map((p) => {
    if (r.torsion?.active)
      p = {
        ...p,
        items: p.items.map((item) =>
          item.kind === "text" && item.text === "Plan non libéré pour exécution"
            ? {
                ...item,
                text: "TORSION : compléments à détailler ; plan non libéré",
              }
            : item,
        ),
      };
    return p;
  });
}

/** Calculation epures are separate from the two-sheet reinforcement plan. */
export function rcCalculationPlans(
  m: RCModel,
  r: RCResult,
  supplied: PlanMetadata,
): RCPlan[] {
  const t = m.documentation?.titleBlock;
  const meta = {
    ...supplied,
    project: t?.projectTitle || supplied.project,
    author: t?.drawnBy || supplied.author,
    date: t?.date || supplied.date,
    revision: t?.revision,
    organization: t?.organization,
    checkedBy: t?.checkedBy,
    projectReference: t?.projectReference,
    sheetOverrides: t?.sheets,
  };
  const out: RCPlan[] = [];
  // The resistance/demand epures stay available as separate calculation drawings.
  if (m.kind === "rc-beam")
    for (const old of legacyRcPlans(
      {
        ...m,
        documentation: {
          ...m.documentation,
          titleBlock: { ...t, sheets: undefined },
        },
      },
      r,
      supplied,
    ).filter((p) => p.number.startsWith("BA-E"))) {
      const d = standardSheet(old.title, old.number, meta, old.scale, 1, 1);
      copyPlanView(
        d,
        old,
        (p) =>
          p.layer !== "FRAME" &&
          (p.kind === "text"
            ? p.y >= 25 && p.y < 175
            : p.kind === "circle"
              ? p.y >= 25 && p.y < 175
              : p.points.every((q) => q[1] >= 25 && q[1] < 175)),
      );
      out.push(d.plan);
    }
  return out;
}
