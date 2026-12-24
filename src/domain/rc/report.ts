import { reportNumber, formatReport } from "../report-format";
import {
  generalReportData,
  geometryReportData,
  constructiveReportData,
} from "./report-context";
import { beamReportDiagrams } from "./report-diagrams";
import type {
  CalculationReport,
  ReportStep,
  ReportSelection,
  ReportBlock,
} from "../report";
import type { Project } from "@/lib/storage";
import type { RCModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { rcPlans } from "./plans";
import { rcCalculationPlans } from "./standard-rc-plan";
import { steelName, columnSteelName, visibleCheck } from "./presentation";
import {
  normativeBasis,
  materialDetails,
  beamFlexureDetails,
  columnFlexureDetails,
  columnStabilityDetails,
  shearDetails,
  serviceStressDetails,
  serviceabilityDetails,
} from "./report-details";
const f = (v: unknown): string =>
  typeof v === "number"
    ? reportNumber(v)
    : Array.isArray(v)
      ? v.map(f).join(" à ")
      : v == null
        ? "—"
        : String(v);
const tex = (v: number) => reportNumber(v, true);
export const rcReportSteps = (column: boolean): ReportStep[] =>
  (column
    ? [
        [
          "model",
          "Données générales et hypothèses",
          "Identification, normes, matériaux, durabilité et enrobage",
        ],
        [
          "geometry",
          "Géométrie et élancement",
          "Section, liaisons, longueurs de flambement, rayons de giration et élancements",
        ],
        [
          "loads",
          "Descente de charges et sollicitations",
          "Gk, Qk, NEd et moments du premier ordre dans les deux plans",
        ],
        [
          "analysis",
          "Imperfections et effets du second ordre",
          "Excentricités, stabilité, courbure ou rigidité nominale",
        ],
        [
          "longitudinal",
          "Dimensionnement à l’ELU",
          "Compression, flexion composée, acier théorique et ratios réglementaires",
        ],
        [
          "transverse",
          "Armatures transversales",
          "Cadres, épingles et espacements des zones courantes et de nœud",
        ],
        [
          "drawing",
          "Dispositions constructives et récapitulatif",
          "Barres réelles, recouvrements, feu si exigé, plans et vérifications",
        ],
      ]
    : [
        [
          "model",
          "Données générales et hypothèses",
          "Ouvrage, normes, matériaux, durabilité et enrobage",
        ],
        [
          "geometry",
          "Géométrie et hauteur utile",
          "Section rectangulaire ou en T, portées et centre de gravité des aciers",
        ],
        [
          "loads",
          "Charges et combinaisons d’actions",
          "Gk, Qk, ELU et ELS caractéristique, fréquente et quasi permanente",
        ],
        [
          "analysis",
          "Sollicitations et courbes enveloppes",
          "Méthode RDM, moments, efforts tranchants et décalage al",
        ],
        [
          "longitudinal",
          "Dimensionnement à l’ELU",
          "Flexion simple, aciers minimaux et maximaux, effort tranchant et cadres",
        ],
        [
          "service",
          "Vérifications ELS",
          "Contraintes, fissuration, flèche totale et domaine du calcul",
        ],
        [
          "drawing",
          "Dispositions constructives et plans",
          "Nomenclature réelle, ancrages, crochets, arrêts de barres et récapitulatif",
        ],
      ]
  ).map(([id, title, description]) => ({ id, title, description }));
export function buildRCReport(
  project: Project,
  m: RCModel,
  r: RCResult,
  selection: ReportSelection,
  author: string,
  generatedAt: string,
): CalculationReport {
  const sections: CalculationReport["sections"] = [],
    column = m.kind === "rc-column";
  const add = (id: string, make: (b: ReportBlock[], full: boolean) => void) => {
    const detail =
      id === "transverse" && !column
        ? selection.longitudinal || selection.transverse
        : id === "checks"
          ? selection.drawing || selection.checks
          : id === "service" && column
            ? false
            : selection[id];
    if (!detail) return;
    const b: ReportBlock[] = [];
    make(b, detail === "full");
    sections.push({
      id,
      title:
        rcReportSteps(column).find((s) => s.id === id)?.title ??
        (id === "checks"
          ? "Récapitulatif des vérifications"
          : "Effort tranchant et cadres"),
      detail,
      blocks: b,
    });
  };
  const table = (b: ReportBlock[], headers: string[], rows: unknown[][]) =>
    b.push({ kind: "table", headers, rows: rows.map((row) => row.map(f)) });
  const text = (b: ReportBlock[], value: string) =>
    b.push({ kind: "text", text: value });
  const formula = (b: ReportBlock[], latex: string) =>
    b.push({ kind: "formula", latex });
  add("model", (b, full) => generalReportData(b, m, r, full));
  add("geometry", (b, full) => geometryReportData(b, m, r, full));
  add("loads", (b, full) => {
    if (m.kind === "rc-beam" && r.torsion?.enabled) {
      text(
        b,
        "Torsion : " +
          (m.torsion?.nature === "compatibility"
            ? "compatibilité, analyse globale référencée : " +
              m.torsion.justification
            : "nécessaire à l’équilibre"),
      );
      table(
        b,
        ["Travée", "Excentricité des charges G/Q (m)"],
        m.spans.map((s) => [s.name, s.eccentricity_m ?? 0]),
      );
      table(
        b,
        ["Appui", "Rotation autour de l’axe de poutre"],
        m.supports.map((s, i) => [
          i + 1,
          s.torsionBlocked ? "Bloquée" : "Libre",
        ]),
      );
      if (m.torsion?.loads.length)
        table(
          b,
          [
            "Travée",
            "Couple appliqué",
            "Position depuis le nu gauche (m)",
            "Gk",
            "Qk",
            "Unité",
          ],
          m.torsion.loads.map((l) => [
            m.spans.find((s) => s.id === l.spanId)?.name,
            l.type === "point" ? "Ponctuel" : "Réparti",
            l.type === "point" ? l.x_m : "Entre nus",
            l.g,
            l.q,
            l.type === "point" ? "kN·m" : "kN·m/m",
          ]),
        );
      text(
        b,
        "Le poids propre de la poutre reste centré. La torsion due aux charges G/Q suit la portée de calcul de flexion ; les couples répartis supplémentaires agissent entre les nus. GJ uniforme, sans calcul de rotation absolue fissurée.",
      );
      if (full)
        table(
          b,
          ["Cas concomitant", "Appui", "Réaction de torsion (kN·m)"],
          r.torsion.cases.flatMap((c: any) =>
            c.reactions.map((a: any) => [
              c.name,
              a.support + 1,
              a.reaction_kNm,
            ]),
          ),
        );
    }
    if (column) {
      if (m.loads.mode === "direct")
        text(
          b,
          "Les efforts sont fournis directement à l’ELU : aucun inventaire Gk/Qk ni dégression par étage n’est reconstitué artificiellement.",
        );
      else
        text(
          b,
          "Gk et Qk sont les actions caractéristiques importées ou saisies pour ce niveau. La dégression éventuelle des charges d’exploitation doit déjà être appliquée dans le module de descente de charges ; elle n’est pas appliquée une seconde fois dans le dimensionnement.",
        );
      if (m.loads.mode === "actions") {
        formula(
          b,
          "N_{Ed}=1.35\\sum N_{G,k}+1.5N_{Q,k,1}+1.5\\sum_{i>1}\\psi_{0,i}N_{Q,k,i}",
        );
        formula(b, "N_{ELS,qp}=\\sum N_{G,k}+\\sum_i\\psi_{2,i}N_{Q,k,i}");
        text(
          b,
          "Les symboles NEd et NELS désignent des efforts normaux en kN, jamais des charges linéiques q. NELS,qp est l’effort quasi permanent utilisé pour le fluage ; ce résultat ne constitue pas une vérification des contraintes ELS du poteau.",
        );
      } else {
        formula(b, "N_{Ed}=N_{Ed,saisi}+1.35G_{pp}");
        text(
          b,
          "Gpp vaut zéro si le poids propre est désactivé. Les efforts ELU saisis ne sont pas recombinés comme des charges caractéristiques.",
        );
        if (m.loads.direct.qp_enabled)
          formula(b, "N_{ELS,qp}=N_{qp,saisi}+G_{pp}");
      }
      if (m.loads.mode === "actions" || m.loads.direct.eccentricity_m) {
        formula(b, "M_{e,p}=N_{saisi} e_p");
        table(
          b,
          [
            "Charge",
            "N saisi (kN)",
            "ey (m)",
            "ez (m)",
            "N × ey (kN·m)",
            "N × ez (kN·m)",
          ],
          m.loads.mode === "actions"
            ? m.loads.actions.map((a) => [
                a.name,
                a.N_kN,
                a.eccentricity_m.y,
                a.eccentricity_m.z,
                a.N_kN * a.eccentricity_m.y,
                a.N_kN * a.eccentricity_m.z,
              ])
            : [
                [
                  "Effort ELU",
                  m.loads.direct.NEd_kN,
                  m.loads.direct.eccentricity_m!.y,
                  m.loads.direct.eccentricity_m!.z,
                  m.loads.direct.NEd_kN * m.loads.direct.eccentricity_m!.y,
                  m.loads.direct.NEd_kN * m.loads.direct.eccentricity_m!.z,
                ],
              ],
        );
        text(
          b,
          "Ces moments d’excentrement concernent les efforts verticaux saisis. Les forces horizontales, le poids propre centré et les imperfections sont traités séparément. Le plan y correspond à la dimension h, le plan z à b.",
        );
      }
      table(
        b,
        ["Combinaison", "NEd tête (kN)", "NEd pied (kN)"],
        r.combinations.map((c: any) => [c.name, c.N_top_kN, c.N_base_kN]),
      );
      const qp = r.cases?.find((c: any) => Number.isFinite(c.N_qp));
      if (qp)
        table(
          b,
          ["Combinaison de service", "NELS,qp au pied (kN)"],
          [["Quasi permanente — fluage", qp.N_qp]],
        );
      text(
        b,
        m.loads.self_weight
          ? "Poids propre du poteau inclus une seule fois à 25 kN/m³."
          : "Aucun poids propre n’est ajouté séparément au G renseigné.",
      );
      if (full) {
        if (m.loads.mode === "actions") {
          table(
            b,
            [
              "Action",
              "Nature",
              "N (kN)",
              "ψ0 / ψ2",
              "M tête y / z (kN·m)",
              "M pied y / z (kN·m)",
            ],
            m.loads.actions.map((a) => [
              a.name,
              a.category,
              a.N_kN,
              `${a.psi0} / ${a.psi2}`,
              `${f(a.moments.y.top)} / ${f(a.moments.z.top)}`,
              `${f(a.moments.y.bottom)} / ${f(a.moments.z.bottom)}`,
            ]),
          );
          const horizontal = m.loads.actions.flatMap((a) =>
            a.transverse.map((load) => [
              a.name,
              `M${load.plane}`,
              load.type === "point" ? "Ponctuelle" : "Répartie",
              load.type === "point"
                ? `${f(load.F_kN)} kN`
                : `${f(load.q_kN_m)} kN/m`,
              load.type === "point"
                ? `${f(load.z_m)} m depuis le pied`
                : `${f(load.z_start_m ?? 0)} à ${f(load.z_end_m ?? m.geometry.l_m)} m depuis le pied`,
            ]),
          );
          if (horizontal.length) {
            table(
              b,
              [
                "Action",
                "Plan",
                "Force horizontale",
                "Valeur caractéristique",
                "Position",
              ],
              horizontal,
            );
            text(
              b,
              m.geometry.static_scheme === "console"
                ? "Console encastrée en pied : chaque charge ponctuelle ou répartie est intégrée sur sa zone réelle d’application, en complément des moments d’extrémité."
                : "Élément entre appuis : les charges transversales créent les moments du premier ordre dans le plan choisi, en complément des moments d’extrémité.",
            );
          }
        }
        table(
          b,
          ["Cas", "Plan", "N (kN)", "M1er ordre max (kN·m)"],
          r.cases.map((c: any) => [
            c.combo ?? c.name ?? c.id,
            c.plane,
            c.N ?? c.N_base,
            c.Mmax,
          ]),
        );
      }
    } else {
      table(
        b,
        [
          "Travée",
          "Gk saisi (kN/m)",
          "Poids propre (kN/m)",
          "Gk total (kN/m)",
          "Qk (kN/m)",
        ],
        m.spans.map((s, i) => [
          s.name,
          s.g_breakdown
            ? Object.values(s.g_breakdown).reduce((a, b) => a + b, 0)
            : s.g_kN_m,
          r.self_weight_kN_m,
          r.permanent_kN_m[i],
          r.variable_kN_m[i],
        ]),
      );
      text(
        b,
        `Poids propre : ${f(r.self_weight_kN_m)} kN/m. ${r.cases.length} disposition(s) ELU ; enveloppe ${m.analysis.patterned ? "de tous les damiers de Q" : "du chargement intégral"}.`,
      );
      if (full) {
        table(
          b,
          [
            "Travée",
            "Planchers (kN/m)",
            "Revêtements (kN/m)",
            "Cloisons (kN/m)",
            "Autres Gk (kN/m)",
          ],
          m.spans.map((s) => [
            s.name,
            s.g_breakdown?.slabs ?? "Non détaillé",
            s.g_breakdown?.finishes ?? "Non détaillé",
            s.g_breakdown?.partitions ?? "Non détaillé",
            s.g_breakdown?.other ?? "Non détaillé",
          ]),
        );
        formula(
          b,
          "q_{Ed}=1.35G_k+1.5Q_k,\\quad q_{car}=G_k+Q_k,\\quad q_{freq}=G_k+\\psi_1Q_k,\\quad q_{qp}=G_k+\\psi_2Q_k",
        );
        text(
          b,
          `ψ1 = ${f(m.serviceability?.psi1 ?? 0.5)} ; ψ2 = ${f(m.serviceability?.psi2 ?? 0.3)} : à confirmer selon la catégorie d’usage. Gk et Qk sont ici des actions linéiques, exprimées en kN/m. Le détail des planchers, revêtements, cloisons et autres charges est repris lorsqu’il a été renseigné. Sans inventaire détaillé, seul le total Gk saisi est justifié par cette note.`,
        );
        table(
          b,
          ["Famille ELS", "Disposition", "Charges par travée (kN/m)"],
          Object.entries(r.service_families ?? {}).flatMap(([family, cases]) =>
            (cases as any[]).map((c) => [
              {
                characteristic: "Caractéristique",
                frequent: "Fréquente",
                quasipermanent: "Quasi permanente",
              }[family as string] ?? family,
              c.name,
              c.q.map(f).join(" ; "),
            ]),
          ),
        );
        table(
          b,
          ["Disposition", "qELU par travée (kN/m)", "Réactions (kN)"],
          r.cases.map((c: any) => [
            c.name,
            c.q.map(f).join(" ; "),
            c.reactions.map(f).join(" ; "),
          ]),
        );
      }
    }
  });
  add("analysis", (b, full) => {
    if (column) {
      if (full) columnStabilityDetails(b, m, r);
      text(
        b,
        `Niveau final : ${r.circular ? "compression centrée" : r.final_stage}. La dispense de second ordre est revérifiée avec le ferraillage réel.`,
      );
      if (!r.circular) {
        table(
          b,
          ["Niveau", "Démarche", "État"],
          r.cascade.map((s: any) => [
            s.stage,
            s.title,
            s.reason ??
              s.verdict ??
              (s.converged === false ? "Non convergé" : "Examiné"),
          ]),
        );
        table(
          b,
          ["Plan", "l0 (m)", "λ"],
          ["y", "z"].map((p) => [
            p,
            r.geometry[`plane_${p}`].l0_m,
            r.geometry[`plane_${p}`].lambda,
          ]),
        );
        if (full) {
          table(
            b,
            ["Cas / plan", "λ", "λlim", "Dispense"],
            r.verification.buckling.map((v: any) => [
              `${v.case} / ${v.plane}`,
              v.lambda ?? v.lam,
              v.lambda_lim ?? v.lam_lim,
              v.ok ? "Oui" : "Second ordre / contrôle requis",
            ]),
          );
          const second = r.verification.sections.flatMap((v: any) =>
            v.sections
              .filter((s: any) => s.second_order)
              .map((s: any) => [v, s.second_order]),
          );
          if (second.length)
            table(
              b,
              [
                "Combinaison / plan",
                "M0Ed (kN·m)",
                "φef",
                "e2 (m) ou EI (MN·m²)",
                "MEd (kN·m)",
              ],
              second.map(([v, s]: any[]) => [
                `${v.combo} / ${v.plane}`,
                s.M0Ed_kNm,
                s.phi_ef_used,
                s.method === "courbure" ? s.e2_m : s.EI_MNm2,
                s.MEd_kNm,
              ]),
            );
        }
      } else {
        text(
          b,
          `λ = ${f(r.final_slenderness.lam)} ; λlim = ${f(r.final_slenderness.lam_lim)}. Compression conventionnelle ${r.final_slenderness.ok ? "admise" : "non admise"}.`,
        );
      }
    } else {
      text(
        b,
        r.method === "elastic"
          ? "Analyse élastique par résolution du système général des trois moments, section constante. Les extrémités simples ou encastrées sont traitées explicitement."
          : "Équilibre plastique statiquement admissible sous chargement intégral, avec contrôle séparé de la ductilité et des réactions.",
      );
      table(
        b,
        ["Section", "MEd (kN·m)"],
        [...r.spans, ...r.supports].map((s: any) => [s.label, s.MEd_kNm]),
      );
      if (full) {
        formula(b, "L_{eff}=L_n+\\min(t_g/2,h/2)+\\min(t_d/2,h/2)");
        formula(
          b,
          "L_iM_{i-1}+2(L_i+L_{i+1})M_i+L_{i+1}M_{i+1}=-\\frac{q_iL_i^3+q_{i+1}L_{i+1}^3}{4}",
        );
        formula(
          b,
          "M_i(x)=\\frac{q_ix(L_i-x)}{2}+M_i^g+\\frac{M_i^d-M_i^g}{L_i}x",
        );
        table(
          b,
          [
            "Appui",
            "Moment théorique (kN·m)",
            "Réduction (kN·m)",
            "Moment retenu (kN·m)",
          ],
          r.supports.map((s: any) => [
            s.label,
            s.theoretical_kNm,
            s.clipping_kNm,
            s.MEd_kNm,
          ]),
        );
        for (const n of r.notes.filter(
          (s: string) => s.includes("Redistrib") || s.includes("redistrib"),
        ))
          text(b, n);
        if (r.redistribution.length)
          table(
            b,
            ["Disposition / appui", "δ", "Avant / après (kN·m)"],
            r.redistribution.map((v: any) => [
              `${v.case} / ${v.support}`,
              v.delta,
              `${f(v.before_kNm)} / ${f(v.after_kNm)}`,
            ]),
          );
      }
      if (full) {
        b.push(...beamReportDiagrams(r));
        table(
          b,
          ["Travée / côté", "Décalage al (m)"],
          r.shear.flatMap((v: any, i: number) =>
            v.critical.map((c: any) => [
              `${i + 1} / ${c.side}`,
              c.shift_mm / 1000,
            ]),
          ),
        );
        text(
          b,
          "La méthode des trois moments est une analyse élastique. La redistribution limitée est explicitement identifiée lorsqu’elle est activée. La répartition Caquot sélectionnable ici concerne les cadres ; elle ne constitue pas une analyse forfaitaire des moments selon une annexe nationale.",
        );
      }
      if (r.comparison.length) {
        table(
          b,
          ["Travée", "As élastique (cm²)", "As plastique (cm²)"],
          r.comparison.map((c: any) => [
            c.span + 1,
            c.elastic_As_mm2 / 100,
            c.plastic_As_mm2 / 100,
          ]),
        );
        table(
          b,
          ["Condition plastique", "État"],
          r.plastic_checks.map((c: any) => [
            c.name,
            c.ok ? "Satisfait" : "Non satisfait",
          ]),
        );
      }
    }
  });
  add("longitudinal", (b, full) => {
    if (column) {
      const q = r.reinforcement,
        l = q.layout;
      table(
        b,
        ["Grandeur", "Valeur"],
        [
          ["Armatures retenues", columnSteelName(l)],
          ["As calculé (cm²)", q.As_req_tot_cm2],
          ["As réel (cm²)", l.As_prov],
          ["As minimal (cm²)", q.As_min_tot_cm2],
          ["d’ réel (m)", l.e_mm / 1000],
        ],
      );
      if (full) {
        columnFlexureDetails(b, m, r);
        formula(
          b,
          "A_{s,min}=\\max\\left(\\frac{N_{Ed}}{f_{yd}};20A_c\\right),\\qquad A_{s,max}=400A_c",
        );
        formula(
          b,
          `A_{s,prov}=${tex(l.As_prov)}\\;\\mathrm{cm^2}${l.As_prov >= q.As_req_tot_cm2 ? "\\ge" : "<"} A_{s,req}=${tex(q.As_req_tot_cm2)}\\;\\mathrm{cm^2}`,
        );
        if (!r.circular)
          table(
            b,
            [
              "Combinaison / plan",
              "Section",
              "MEd (kN·m)",
              "MRd (kN·m)",
              "État",
            ],
            r.verification.sections.flatMap((v: any) =>
              v.sections.map((s: any) => [
                `${v.combo} / ${v.plane}`,
                s.name,
                s.M,
                s.MRd,
                s.ok ? "Satisfait" : "À corriger",
              ]),
            ),
          );
      }
    } else {
      table(
        b,
        [
          "Section",
          "Nappe",
          "As calculé (cm²)",
          "As réel (cm²)",
          "Nomenclature",
        ],
        [...r.spans, ...r.supports].flatMap((s: any) => [
          [
            s.label,
            s.tension.mounting ? "Montage" : "Tendue",
            s.As1_req_mm2 / 100,
            s.tension.area_mm2 / 100,
            steelName(s.tension),
          ],
          [
            s.label,
            s.compression.mounting
              ? "Montage"
              : s.As2_req_mm2 > 0
                ? "Comprimée"
                : "Opposée",
            s.As2_req_mm2 / 100,
            s.compression.area_mm2 / 100,
            steelName(s.compression),
          ],
        ]),
      );
      if (full) {
        beamFlexureDetails(b, m, r);
        formula(b, "A_{s,max}=0.04A_c");
        table(
          b,
          [
            "Section",
            "As min / requis (cm²)",
            "As tendu réel (cm²)",
            "As total / max (cm²)",
            "Statut",
          ],
          [...r.spans, ...r.supports].map((v: any) => [
            v.label,
            `${f(v.As_min_mm2 / 100)} / ${f(v.As1_req_mm2 / 100)}`,
            v.tension.area_mm2 / 100,
            `${f((v.tension.area_mm2 + v.compression.area_mm2) / 100)} / ${f(v.As_max_mm2 / 100)}`,
            v.tension.area_mm2 >= v.As1_req_mm2 - 1e-8 &&
            v.tension.area_mm2 + v.compression.area_mm2 <= v.As_max_mm2 + 1e-8
              ? "Satisfait"
              : "Non satisfait",
          ]),
        );
        table(
          b,
          [
            "Section",
            "d (m)",
            "d réel (m)",
            "z (m)",
            "μ / μlim",
            "As comprimé requis (cm²)",
            "σs ELS (MPa)",
          ],
          [...r.spans, ...r.supports].map((s: any) => [
            s.label,
            s.d_mm / 1000,
            s.actual_d_mm / 1000,
            s.z_mm / 1000,
            `${f(s.mu)} / ${f(s.mu_limit)}`,
            s.As2_req_mm2 / 100,
            s.service?.sigma_s_MPa ?? "Non vérifié",
          ]),
        );
      }
    }
  });
  add("transverse", (b, full) => {
    if (column) {
      const q = r.reinforcement,
        t = q.transverse;
      table(
        b,
        ["Disposition", "Valeur"],
        [
          ["Cadres", `HA${t.phi_t_mm}`],
          ["Pas courant (cm)", t.s_current_cm],
          ["Pas aux nœuds (cm)", t.s_node_cm],
          ["Recouvrement (cm)", q.lap?.l0_cm ?? "Désactivé"],
        ],
      );
      if (full) {
        formula(
          b,
          "s_{cl,t,max}=\\min(20\\phi_{l,min};b;h;0.40\\,\\mathrm{m}),\\quad s_{noeud}\\le0.6s_{cl,t,max}",
        );
        if (q.lap) {
          formula(
            b,
            "f_{bd}=2.25\\eta_1\\eta_2f_{ctd},\\quad l_{b,rqd}=\\frac{\\phi}{4}\\frac{\\sigma_{sd}}{f_{bd}},\\quad l_0=\\max(\\alpha_4\\alpha_6l_{b,rqd};15\\phi;0.20\\,\\mathrm{m})",
          );
          text(
            b,
            q.lap.basis ??
              "Recouvrement de barres comprimées, avec contrôle des cadres et du taux d’armatures dans la zone.",
          );
        }
      }
    } else {
      table(
        b,
        ["Travée / côté", "VEd (kN)", "VRd,max (kN)", "cot θ", "Cadres"],
        r.shear.flatMap((s: any, i: number) =>
          s.critical.map((c: any) => [
            `${i + 1} / ${c.side}`,
            c.VEd_kN,
            c.VRdmax_kN,
            c.cot_theta,
            `${m.detailing.branches} brins HA${m.detailing.phi_t_mm} / ${f(c.spacing_mm / 10)} cm`,
          ]),
        ),
      );
      if (r.torsion?.enabled) {
        b.push({
          kind: "heading",
          text: "Torsion — bielles et besoins complémentaires",
        });
        text(
          b,
          "Les couples appliqués et les excentricités des charges sont combinés avec les mêmes dispositions G/Q que M et V. Angle de 45° commun au cisaillement et à la torsion. Les valeurs d’une ligne sont concomitantes.",
        );
        table(
          b,
          [
            "Travée",
            "Cas",
            "x (m)",
            "M (kN·m)",
            "V (kN)",
            "T (kN·m)",
            "Interaction béton",
          ],
          r.torsion.spans.map((s: any) => {
            const c = s.critical;
            return [
              s.label,
              c.combination,
              c.x_m,
              c.M_kNm,
              c.V_kN,
              c.T_kNm,
              c.concrete_ratio,
            ];
          }),
        );
        table(
          b,
          [
            "Travée",
            "As,T périphérique (cm²)",
            "V+T par paroi (cm²/m)",
            "Pas maximal HA" + m.detailing.phi_t_mm + " (cm)",
          ],
          r.torsion.spans.map((s: any) => [
            s.label,
            s.AslT_cm2,
            s.required_cm2_m,
            s.spacing_cm,
          ]),
        );
        if (full) {
          formula(
            b,
            "T_{Rd,max}=2\\nu f_{cd}A_kt_{ef}\\sin\\theta\\cos\\theta,\\quad \\frac{|T_{Ed}|}{T_{Rd,max}}+\\frac{|V_{Ed}|}{V_{Rd,max}}\\le1",
          );
          formula(
            b,
            "A_{sl,T}=\\frac{|T_{Ed}|u_k\\cot\\theta}{2A_kf_{yd}},\\qquad \\left(\\frac{A_{sw}}s\\right)_{T,paroi}=\\frac{|T_{Ed}|}{2A_kf_{ywd}\\cot\\theta}",
          );
          table(
            b,
            ["Géométrie équivalente", "Valeur"],
            [
              ["tef (m)", r.torsion.geometry.tef_min_m],
              ["Ak (m²)", r.torsion.geometry.Ak_m2],
              ["uk (m)", r.torsion.geometry.uk_m],
            ],
          );
        }
        for (const pending of r.torsion.pending) text(b, pending);
        if (r.torsion.active)
          text(
            b,
            "Le plan de flexion joint ne comprend pas ces compléments : ne pas l’utiliser comme plan complet M+V+T.",
          );
      }
      if (full) {
        shearDetails(b, m, r);
        table(
          b,
          ["Travée", "Côté", "Pas (cm)", "Nombre", "Début / fin (m)"],
          r.shear.flatMap((s: any, i: number) =>
            s.zones.map((z: any) => [
              i + 1,
              z.side === 0 ? "Gauche" : z.side === 1 ? "Droite" : "Complément",
              z.spacing_mm / 10,
              z.count,
              `${f(z.start_m)} / ${f(z.end_m)}`,
            ]),
          ),
        );
        if (r.flange.length) {
          formula(
            b,
            "v_{Ed}=\\frac{\\Delta F_d}{h_f\\Delta x},\\qquad\\frac{A_{sf}}{s_f}\\ge\\frac{v_{Ed}h_f}{f_{yd}\\cot\\theta_f}",
          );
          table(
            b,
            ["Travée", "vEd (MPa)", "vRd,max (MPa)", "Couture par côté"],
            r.flange.map((s: any, i: number) => [
              i + 1,
              s.vEd_MPa,
              s.VRdmax_MPa,
              `HA${s.phi_mm} / ${f(s.spacing_mm / 10)} cm`,
            ]),
          );
        }
      }
    }
  });
  add("service", (b, full) => {
    if (full) serviceStressDetails(b, m, r);
    else if (column)
      text(
        b,
        "Contraintes ELS du poteau : non calculées ; la combinaison quasi permanente du second ordre sert au fluage, pas à une vérification des contraintes.",
      );
    else
      table(
        b,
        ["Section", "État", "σc (MPa)", "σs (MPa)", "Vérification"],
        [...r.spans, ...r.supports].map((s: any) => [
          s.label,
          s.service
            ? s.service.cracked
              ? "Fissurée"
              : "Non fissurée"
            : "Non calculée",
          s.service?.sigma_c_MPa,
          s.service?.sigma_s_MPa,
          s.service
            ? s.service.ok
              ? "Satisfait"
              : "À corriger"
            : "Non vérifiée",
        ]),
      );
    text(
      b,
      "La vérification des contraintes ne vaut ni contrôle de l’ouverture des fissures, ni contrôle de la déformation. Ces vérifications sont distinguées ci-dessous.",
    );
    serviceabilityDetails(b, m, r, full);
  });
  add("drawing", (b, full) => {
    constructiveReportData(b, m, r, full);
    const date = new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
    }).format(new Date(generatedAt));
    for (const plan of rcCalculationPlans(m, r, {
      project: project.name,
      author,
      date,
    }))
      b.push({ kind: "plan", plan });
    for (const plan of rcPlans(m, r, { project: project.name, author, date }))
      b.push({ kind: "plan", plan });
    text(
      b,
      "Schéma de principe établi avec les barres et cadres calculés. Les assemblages, barres communes aux appuis, façonnages et longueurs finales doivent être détaillés sur le plan d’exécution.",
    );
  });
  add("checks", (b, full) => {
    const failed = r.checks.filter((c) => !c.ok);
    text(
      b,
      failed.length
        ? `${failed.length} contrôle(s) non satisfait(s) : le dimensionnement doit être corrigé.`
        : !r.scope_complete
          ? "Les contrôles disponibles sont satisfaits, mais une vérification complémentaire est nécessaire."
          : "Les contrôles calculés sont satisfaits dans le domaine indiqué.",
    );
    text(
      b,
      `${r.checks.length - failed.length} contrôle(s) satisfait(s) sur ${r.checks.length}.`,
    );
    table(
      b,
      ["Contrôle", "Valeur", "Référence", "État"],
      (full ? r.checks : failed)
        .map(visibleCheck)
        .map((c) => [
          c.name,
          c.value == null ? "—" : `${f(c.value)} ${c.unit}`,
          c.limit == null ? "—" : `${f(c.limit)} ${c.unit}`,
          c.ok ? "Satisfait" : "À corriger",
        ]),
    );
    if (full) for (const n of r.notes) text(b, n);
  });
  // A scoped engineering result must retain its limitations even if the user
  // selects only the reinforcement or drawing chapter.
  sections.push({
    id: "scope",
    title: "Domaine de validité et points d’attention",
    detail: "summary",
    blocks: [
      r.checks.some((c) => !c.ok)
        ? "Des contrôles ne sont pas satisfaits : ce résultat doit être corrigé avant utilisation."
        : !r.scope_complete
          ? "Une vérification complémentaire est nécessaire avant de conclure sur ce dimensionnement."
          : "Les contrôles calculés sont satisfaits uniquement dans le domaine indiqué ci-dessous.",
      ...r.warnings,
      ...r.limits,
    ].map((s) => ({
      kind: "text",
      text: s,
    })),
  });
  const chapters = rcReportSteps(column).flatMap((step) => {
    const source = sections.find((s) => s.id === step.id);
    if (!source) return [];
    const blocks = [...source.blocks];
    if (!column && step.id === "longitudinal") {
      const shear = sections.find((s) => s.id === "transverse");
      if (shear)
        blocks.push(
          {
            kind: "heading",
            text: "Effort tranchant et armatures transversales",
          },
          ...shear.blocks,
        );
    }
    if (step.id === "drawing") {
      const checks = sections.find((s) => s.id === "checks");
      if (checks)
        blocks.push(
          { kind: "heading", text: "Récapitulatif des vérifications" },
          ...checks.blocks,
        );
    }
    return [{ ...source, title: step.title, blocks }];
  });
  const scope = sections.find((s) => s.id === "scope");
  if (scope) chapters.push(scope);
  return formatReport({
    project: project.name,
    type: column
      ? "Dimensionnement EC2 — poteau BA"
      : "Dimensionnement EC2 — poutre BA",
    generatedAt,
    author,
    method: column
      ? "Cascade compression / flexion composée / second ordre, EC2"
      : "Analyse de poutre et dimensionnement flexion / effort tranchant, EC2",
    sections: chapters,
  });
}
