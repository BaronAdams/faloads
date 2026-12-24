import { calculatedSpacingCm } from "./reinforcement-spacing";
import { wallGeometrySvg } from "./wall-geometry";
import { wallTransverseDetail } from "./wall-plans";
import { transverseRules } from "./transverse-details";
import type { Project } from "@/lib/storage";
import type { RCResult } from "@/lib/rc-engine";
import type {
  CalculationReport,
  ReportBlock,
  ReportSelection,
  ReportStep,
} from "../report";
import { formatReport, reportNumber } from "../report-format";
import { tieRoles, type WallStudyModel } from "./wall-model";
import { wallStudySvg } from "./wall-drawing";
import { wallPlans } from "./wall-plans";
import { tiePlans } from "./standard-wall-plan";
import { verificationTable } from "../foundation-verification";
import {
  wallStiffeningBlocks,
  stiffenedStressCalculation,
} from "./wall-stiffening-report";
const f = (n: number) => reportNumber(n);
const ft = (n: number) => reportNumber(n, true);
export const wallReportSteps = (wall: boolean): ReportStep[] => [
  {
    id: "model",
    title: "Données et domaine du modèle",
    description:
      "Géométrie, matériaux, efforts directs et hypothèses normatives",
  },
  {
    id: "analysis",
    title: wall
      ? "Stabilité et sollicitations des bandes"
      : "Continuité et traction de calcul",
    description: wall
      ? "Longueur de flambement, contraintes et comparaison en béton non armé"
      : "Rôle du chaînage et distinction entre minimum constructif et robustesse",
  },
  {
    id: "reinforcement",
    title: "Dimensionnement des armatures",
    description: "Section théorique, minima, nomenclature réelle et contrôles",
  },
  {
    id: "drawing",
    title: wall
      ? "Plans de ferraillage"
      : "Schéma et dispositions constructives",
    description: wall
      ? "Élévation, coupes, nappes et raidisseurs ; planches A4 avec cartouche"
      : "Faces, espacements ou cage ; détails restant à justifier",
  },
];
export function buildWallReport(
  project: Project,
  m: WallStudyModel,
  r: RCResult,
  selection: ReportSelection,
  author: string,
  generatedAt: string,
): CalculationReport {
  const wall = m.kind === "rc-wall",
    s = r.reinforcement,
    sections: CalculationReport["sections"] = [];
  const add = (id: string, blocks: ReportBlock[]) => {
    const detail = selection[id];
    if (!detail) return;
    sections.push({
      id,
      title: wallReportSteps(wall).find((v) => v.id === id)!.title,
      detail,
      startNewPage: id === "drawing",
      blocks,
    });
  };
  const table = (
    headers: string[],
    rows: (string | number)[][],
  ): ReportBlock => ({
    kind: "table",
    headers,
    rows: rows.map((row) => row.map((v) => (typeof v === "number" ? f(v) : v))),
  });
  const text = (text: string): ReportBlock => ({ kind: "text", text });
  const full = (id: string) => selection[id] === "full";
  add("model", [
    text(
      "Base normative : EN 1992-1-1:2004/2005, chapitres 5/6/9/12. Aucune justification globale du bâtiment, du séisme, du feu ou des ELS n’est impliquée.",
    ),
    table(
      ["Paramètre", "Valeur", "Unité"],
      wall
        ? [
            ["Longueur", m.geometry.length_m, "m"],
            ["Épaisseur", m.geometry.thickness_m, "m"],
            ["Hauteur", m.geometry.height_m, "m"],
            ["NEd", m.loads.NEd_kN, "kN"],
            ["MEd dans le plan", m.loads.MEd_in_kNm, "kN·m"],
            ["MEd hors plan", m.loads.MEd_out_kNm, "kN·m"],
            ["VEd", m.loads.VEd_kN, "kN"],
          ]
        : [
            ["Longueur", m.geometry.length_m, "m"],
            ["Largeur", m.geometry.b_m, "m"],
            ["Hauteur", m.geometry.h_m, "m"],
            ["Traction NEd", m.loads.NEd_kN, "kN"],
          ],
    ),
    table(
      [
        "Matériau",
        "Résistance caractéristique · MPa",
        "Résistance de calcul · MPa",
      ],
      [
        ["Béton", m.materials.fck, m.materials.fck / 1.5],
        ["Acier", m.materials.fyk, m.materials.fyk / 1.15],
      ],
    ),
  ]);
  const modelSection = sections.find((v) => v.id === "model");
  if (wall) {
    modelSection?.blocks.unshift({ kind: "svg", svg: wallGeometrySvg(m) });
    if (r.geometry.section)
      modelSection?.blocks.push(...wallStiffeningBlocks(m, r));
  }
  modelSection?.blocks.push(
    table(
      ["Enrobage nominal · mm", "Tolérance Δcdev · mm", "Granulat dg · mm"],
      [[m.detailing.cnom_mm, m.detailing.coverDev_mm, m.detailing.dg_mm]],
    ),
  );
  if (wall) {
    const q = r.geometry.section;
    const blocks: ReportBlock[] = [
      table(
        ["β", "l0 · m", "λ", "ei · m"],
        [
          [
            r.geometry.beta,
            r.geometry.l0_m,
            r.geometry.lambda_,
            r.geometry.ei_m,
          ],
        ],
      ),
      table(
        [
          "Bande",
          "Largeur · m",
          "NEd · kN",
          "M0Ed · kN·m",
          "MEd total · kN·m",
          "MRd · kN·m",
        ],
        r.strips.map((v: any) => [
          v.element ? `${v.index} · ${v.element}` : v.index,
          v.width_m,
          v.NEd_kN,
          v.M0Ed_kNm,
          v.MEd_kNm,
          v.capacity.MRd_kNm,
        ]),
      ),
    ];
    if (full("analysis"))
      blocks.unshift(
        {
          kind: "calculation",
          title: "Contraintes et bandes",
          reference: "EC2 §§5.8 et 12.6.5",
          explanation:
            "Intégration de la contrainte linéaire sur chaque bande ; second ordre dans l’épaisseur, deux nappes symétriques. La somme des efforts des bandes conserve l’effort normal du voile.",
          formula: String.raw`n(y)=\frac{N_{Ed}}{L}+\frac{12M_{Ed,\parallel}}{L^3}y,\quad N_i=\int_{y_i^-}^{y_i^+}n(y)\,dy`,
          substitution: String.raw`N_{Ed}=${ft(m.loads.NEd_kN)},\quad L=${ft(m.geometry.length_m)},\quad M_{Ed,\parallel}=${ft(Math.abs(m.loads.MEd_in_kNm))}`,
          result: String.raw`n_{bandes}=${r.strips.length},\quad l_0=${ft(r.geometry.l0_m)}\;\mathrm{m}`,
        },
        {
          kind: "formula",
          latex: String.raw`N_{Rd,12}=b_i t f_{cd,pl}\min\left[1.14\left(1-\frac{2e}{t}\right)-0.026\frac{l_0}{t};\,1-\frac{2e}{t}\right]`,
        },
        text(
          "La comparaison en béton non armé exige également un effort de compression et un élancement au plus égal à 86. Si elle n’est pas vérifiée, le dimensionnement armé est poursuivi.",
        ),
        verificationTable(
          ["Bande", "NRd1 · kN", "NRd12 · kN", "NEd / NRd · kN"],
          r.strips.map((v: any) => ({
            values: [
              v.element ? `${v.index} · ${v.element}` : String(v.index),
              f(v.NRd1_kN),
              f(v.NRd12_kN),
              `${f(v.NEd_kN)} ${v.NEd_kN <= Math.min(v.NRd1_kN, v.NRd12_kN) ? "≤" : ">"} ${f(Math.min(v.NRd1_kN, v.NRd12_kN))}`,
            ],
            verified: v.plain_ok,
          })),
        ),
      );
    if (q && full("analysis")) {
      const index = blocks.findIndex(
        (b) => b.kind === "calculation" && b.title === "Contraintes et bandes",
      );
      if (index >= 0) blocks[index] = stiffenedStressCalculation(m, r);
    }
    if (full("analysis"))
      for (const v of r.strips) {
        const o = v.second_order;
        if (!o) continue;
        blocks.push(
          {
            kind: "heading",
            text: `Bande ${v.index}${v.element ? " · " + v.element : ""} — ${m.geometry.secondOrder === "rigidite" ? "rigidité nominale" : "courbure nominale"}`,
          },
          table(
            ["Grandeur", "Valeur"],
            m.geometry.secondOrder === "rigidite"
              ? [
                  ["Ic · m⁴", o.Ic_m4],
                  ["Is · m⁴", o.Is_m4],
                  ["Kc", o.Kc],
                  ["EI · MN·m²", o.EI_MNm2],
                  ["NB · MN", o.NB_MN],
                  ["MEd · kN·m", v.MEd_kNm],
                ]
              : [
                  ["Kr", o.Kr],
                  ["Kφ", o.Kphi],
                  ["1/r · m⁻¹", o.inv_r],
                  ["e2 · m", o.e2_m],
                  ["M2 · kN·m", o.M2_kNm],
                  ["MEd · kN·m", v.MEd_kNm],
                ],
          ),
        );
      }
    add("analysis", blocks);
    add("reinforcement", [
      ...(full("reinforcement")
        ? [
            {
              kind: "calculation" as const,
              title: "Aciers verticaux et horizontaux",
              reference: "EC2 §§6.1, 9.6.2–9.6.4",
              explanation:
                (q
                  ? "La disposition uniforme enveloppe toutes les parties : l’épaisseur maximale fixe le minimum commun et l’épaisseur minimale le maximum commun. "
                  : "") +
                "Compatibilité des déformations parabole-rectangle, moment autour du centre de gravité. Recherche de la section symétrique puis contrôle de chaque nomenclature avec son propre axe et sa rigidité ; minima recommandés, sans interpolation française de NRd6.",
              formula: String.raw`A_{sv,\min}=0.002A_c,\quad A_{sv,\max}=0.04A_c,\quad A_{sh,face}\geq\max(0.25A_{sv};0.001A_c)`,
              substitution: q
                ? String.raw`\begin{aligned}A_{sv,\min}&=0.002\times${ft(s.thickness_max_m)}\times10^4=${ft(s.As_min_cm2_m)}\;\mathrm{cm^2/m}\\A_{sv,\max}&=0.04\times${ft(s.thickness_min_m)}\times10^4=${ft(s.As_max_cm2_m)}\;\mathrm{cm^2/m}\end{aligned}`
                : String.raw`A_c=${ft(m.geometry.thickness_m)}\times1\;\mathrm{m^2/m}`,
              result: String.raw`A_{sv,req}=${ft(s.As_required_cm2_m)}\;\mathrm{cm^2/m}\quad\text{(deux faces)}`,
            },
          ]
        : []),
      table(
        [
          "Armatures",
          "Calculées",
          "Requises avec minimum",
          "Réelles",
          "Nomenclature",
        ],
        [
          [
            "Verticales, deux faces · cm²/m",
            s.As_calculated_cm2_m,
            s.As_required_cm2_m,
            s.As_total_cm2_m,
            `HA${s.phi_mm} / ${calculatedSpacingCm(s.spacing_cm)} cm par face`,
          ],
          [
            "Horizontales, par face · cm²/m",
            "—",
            "—",
            s.Ash_face_cm2_m,
            `HA${s.horizontalPhi_mm} / ${calculatedSpacingCm(s.horizontalSpacing_cm)} cm`,
          ],
        ],
      ),
      table(
        ["Cisaillement VEd · kN", "VRd,c · kN", "Conclusion"],
        [
          [
            r.shear.VEd_kN,
            r.shear.VRdc_kN,
            r.shear.VEd_kN <= r.shear.VRdc_kN
              ? "Sans armatures calculées de cisaillement"
              : "Étude bielles-tirants requise",
          ],
        ],
      ),
    ]);
    const transverse = wallTransverseDetail(m, r),
      links = transverseRules(transverse);
    sections
      .find((v) => v.id === "reinforcement")
      ?.blocks.push(
        table(
          ["Disposition de maintien", "Valeur retenue", "Condition"],
          [
            [
              "Cavaliers en U aux rives",
              `HA${s.horizontalPhi_mm} ; retour ≥ ${f(links.returnLength)} m`,
              "Aux niveaux des horizontales ; ancrages à coordonner",
            ],
            [
              "Épingles entre nappes",
              transverse.required
                ? `HA${links.phi} ; maillage ≤ ${f(100 * links.sx)} × ${f(100 * links.sy)} cm`
                : "Dispense en zone courante",
              transverse.required
                ? `Densité proposée ${f(links.density)} /m² ; ancrages à justifier`
                : "φv ≤ 16 mm et cnom > 2φv",
            ],
            [
              "Cadres",
              transverse.dense
                ? `HA${links.phi} ; pas ≤ ${f(100 * links.sy)} cm`
                : "Non requis par le critère As,v > 0,02Ac",
              "Maintien latéral des barres comprimées",
            ],
            [
              "Ligatures",
              "Croisements nécessaires au maintien des nappes",
              "Aucune résistance structurelle créditée",
            ],
            [
              "Cavaliers en V aux jonctions",
              "Repère VJ sur les plans",
              "Efforts, diamètre et ancrages du nœud à justifier",
            ],
          ],
        ),
        text(
          `Les axes des barres principales tiennent compte de ${f(s.linkOffset_mm ?? 0)} mm supplémentaires lorsqu’un maintien transversal est nécessaire. Les armatures de maintien figurent dans les plaques de répartition et la coupe horizontale de repérage, avec leurs limites de mise en place.`,
        ),
      );
    if (full("reinforcement")) {
      const target = sections.find((v) => v.id === "reinforcement");
      const governing = r.strips.reduce((a: any, b: any) =>
        a.MEd_kNm / Math.max(a.capacity.MRd_kNm, 1e-9) >=
        b.MEd_kNm / Math.max(b.capacity.MRd_kNm, 1e-9)
          ? a
          : b,
      );
      target?.blocks.push(
        {
          kind: "calculation",
          title: "Équilibre de la section avec les aciers réels",
          reference: "EC2 §6.1 — compatibilité des déformations",
          explanation:
            "Résolution de la position de l’axe neutre avec contraintes signées, compression positive. La recherche théorique s’arrête quand la capacité satisfait le moment total, puis les minima sont appliqués. Le second ordre est recalculé avec les aciers réels." +
            (governing.capacity.steelOnly
              ? " La bande en traction est vérifiée en acier seul, sans crédit pour le béton."
              : ""),
          formula: String.raw`\begin{aligned}N_{Rd}&=F_c+A_{s1}\sigma_{s1}+A_{s2}\sigma_{s2}\\M_{Rd}&=F_c(t/2-y_c)+A_{s1}\sigma_{s1}(t/2-a)+A_{s2}\sigma_{s2}(t/2-d)\end{aligned}`,
          substitution: String.raw`A_{s1}=A_{s2}=${ft(s.As_face_cm2_m * governing.width_m)}\;\mathrm{cm^2},\quad d=${ft(governing.d_m)}\;\mathrm{m},\quad N_{Ed}=${ft(governing.NEd_kN)}\;\mathrm{kN}`,
          result: String.raw`M_{Rd}=${ft(governing.capacity.MRd_kNm)}\;\mathrm{kN\,m}\geq M_{Ed}=${ft(governing.MEd_kNm)}\;\mathrm{kN\,m}`,
          conclusion: `Bande ${governing.index}, rapport MEd/MRd le plus élevé. Les états de toutes les bandes sont détaillés ci-dessous.`,
        },
        table(
          [
            "Bande",
            "x · m",
            "d · m",
            "Fc · kN",
            "σs1 · MPa",
            "σs2 · MPa",
            "MRd · kN·m",
          ],
          r.strips.map((v: any) => [
            v.element ? `${v.index} · ${v.element}` : v.index,
            v.capacity.steelOnly ? "Acier seul" : v.capacity.x_m,
            v.d_m,
            v.capacity.Fc_kN ?? "—",
            v.capacity.sigma_sc_MPa ?? "—",
            v.capacity.sigma_s_MPa ?? "—",
            v.capacity.MRd_kNm,
          ]),
        ),
      );
    }
  } else {
    add("analysis", [
      text(
        `Rôle : ${tieRoles[m.role]}. Continuité et ancrages déclarés ${m.geometry.continuityConfirmed ? "confirmés par l’utilisateur" : "non confirmés"}. Les minima constructifs ne déterminent pas les forces générales de robustesse.`,
      ),
      table(
        [
          "Traction · kN",
          "Minimum constructif · cm²",
          "Section de traction · cm²",
        ],
        [[m.loads.NEd_kN, s.As_constructive_cm2, s.As_calculated_cm2]],
      ),
    ]);
    add("reinforcement", [
      ...(full("reinforcement")
        ? [
            {
              kind: "calculation" as const,
              title: "Dimensionnement en traction",
              reference:
                "EC2 §9.10 ; dispositions constructives complémentaires",
              explanation:
                "Le minimum dépend du rôle ; les minima par mètre sont multipliés par la largeur d’influence. Le choix réel respecte les espacements et l’enrobage. γS=1,15 conservé, y compris pour le tirant en situation accidentelle.",
              formula: String.raw`A_{s,req}=\max\left(A_{s,constructif};\frac{N_{Ed}}{f_{yd}}\right),\quad f_{yd}=\frac{f_{yk}}{1.15}`,
              substitution: String.raw`f_{yd}=${ft(m.materials.fyk)}/1.15=${ft(r.materials.fyd_MPa)}\;\mathrm{MPa}`,
              result: String.raw`A_{s,req}=${ft(s.As_required_cm2)}\;\mathrm{cm^2}`,
            },
          ]
        : []),
      table(
        ["Calculée · cm²", "Requise · cm²", "Réelle · cm²", "Nomenclature"],
        [
          [
            s.As_calculated_cm2,
            s.As_required_cm2,
            s.As_real_cm2,
            `${s.n} HA${s.phi_mm}`,
          ],
        ],
      ),
      table(
        ["Ancrage droit indicatif · m", "Mandrin minimal · mm", "Conditions"],
        [
          [
            r.anchorage.lbd_m,
            r.anchorage.mandrel_mm,
            "Bonne adhérence ; α1…α5 = 1 ; nœud non vérifié",
          ],
        ],
      ),
    ]);
  }
  if (wall && selection.drawing) {
    sections.push({
      id: "reinforcement-plan",
      title: "Plans de ferraillage",
      detail: selection.drawing,
      blocks: wallPlans(m, r, {
        project: project.name,
        author,
        date: new Intl.DateTimeFormat("fr-FR").format(new Date(generatedAt)),
      }).map((plan) => ({ kind: "plan", plan })),
    });
  } else if (!wall && selection.drawing)
    add(
      "drawing",
      tiePlans(m, r, {
        project: project.name,
        author,
        date: new Intl.DateTimeFormat("fr-FR").format(new Date(generatedAt)),
      }).map((plan) => ({ kind: "plan" as const, plan })),
    );
  if (!sections.length)
    throw Error("Sélectionnez au moins une étape de la note.");
  sections.push({
    id: "scope",
    title: "Vérifications et limites de la note",
    detail: "full",
    blocks: [
      verificationTable(
        ["Contrôle"],
        r.checks.map((c) => ({ values: [c.name], verified: c.ok })),
      ),
      ...r.notes.map((note: string) =>
        text(
          note.replace(
            "Les minima des figures 4.40–4.41 sont des dispositions constructives, pas les forces générales de robustesse du §9.10.",
            "Les minima constructifs retenus ne remplacent pas le calcul des forces générales de robustesse selon l’EC2 §9.10.",
          ),
        ),
      ),
      ...r.limits.map(text),
    ],
  });
  const planIndex = sections.findIndex((s) => s.id === "reinforcement-plan");
  if (planIndex >= 0) sections.push(...sections.splice(planIndex, 1));
  return formatReport({
    project: project.name,
    type: `Dimensionnement EC2 — ${wall ? "voile BA" : "chaînage BA"}`,
    generatedAt,
    author,
    method: wall
      ? "Bandes verticales · flexion composée · second ordre"
      : "Traction et dispositions constructives de liaison",
    sections,
  });
}
