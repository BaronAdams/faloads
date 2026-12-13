import type { ReportBlock } from "./report";
import type { WindModel, WindResult } from "./wind";
import { reportNumber as f } from "./report-format";
export function windReportBlocks(
  w: WindModel,
  r: WindResult | null,
  share = 1,
): ReportBlock[] {
  if (!r)
    return [
      {
        kind: "text",
        text: "Vent EC1 désactivé pour cette étude. Aucune vérification au vent n’est revendiquée.",
      },
    ];
  const blocks: ReportBlock[] = [
    {
      kind: "text",
      text: `Vent EC1 — ${w.country}. Source de vb,0 : ${w.reference}. Profil ${w.profile === "en" ? "EN recommandé" : "France, article C3306 v1 de 2014"} ; terrain ${w.terrain}. Part transmise au voile : ${f(share * 100)} %.`,
    },
    {
      kind: "table",
      headers: [
        "vb,0 · m/s",
        "cdir",
        "cseason",
        "co",
        "ρ · kg/m³",
        "qb · kPa",
        "qp(h) · kPa",
      ],
      rows: [
        [
          w.vb0,
          w.cdir,
          w.cseason,
          w.co,
          w.rho,
          r.peak.qb_kPa,
          r.peak.qp_kPa,
        ].map((v) => f(v!)),
      ],
    },
    {
      kind: "formula",
      latex: String.raw`v_b=c_{dir}c_{season}v_{b,0},\quad q_p(z)=(1+7I_v(z))\frac{\rho v_m^2(z)}{2}`,
    },
    {
      kind: "text",
      text: "Unités de la formule : Pa ; les valeurs présentées sont divisées par 1000 pour obtenir kPa. Les résultats globaux sont caractéristiques ; les valeurs ELU affichées utilisent γW=1,5. Le bilan intérieur d’un bâtiment fermé ne s’ajoute pas à la résultante horizontale globale.",
    },
  ];
  for (const d of r.directions) {
    blocks.push(
      {
        kind: "heading",
        text: `Vent ±${d.axis.toUpperCase()} — résultante et cumulés`,
      },
      {
        kind: "text",
        text: `b=${f(d.b_m)} m ; d=${f(d.d_m)} m ; cs·cd=${f(d.cscd)} ; corrélation D/E=${f(d.coefficients.correlation)} ; cpe,D=${f(d.coefficients.D)}, cpe,E=${f(d.coefficients.E)} (aire globale ${f(d.b_m * r.height_m)} m²). ${w.structural === "manual" ? `Coefficient structural justifié par : ${w.structuralReference}.` : "cs·cd=1 dans le domaine simplifié contrôlé."}`,
      },
      {
        kind: "table",
        headers: [
          "Altitude · m",
          "F étage · kN",
          "V cumulé · kN",
          "M en pied · kN·m",
          "V ELU · kN",
        ],
        rows: [...d.storeys]
          .reverse()
          .map((s) => [
            `${f(s.bottom_m)}–${f(s.top_m)}`,
            f(s.force_kN * share),
            f(s.shear_kN * share),
            f(s.moment_kNm * share),
            f(1.5 * s.shear_kN * share),
          ]),
      },
      {
        kind: "text",
        text: "Pressions locales au sommet : aire chargée ≥10m², cas de pression intérieure séparés. Ni corrélation globale ni cs·cd ne réduisent ces pressions locales.",
      },
      {
        kind: "table",
        headers: ["Zone", "cpe,10", "wnet · kPa"],
        rows: d.local.map((l) => [
          l.zone,
          f(l.cpe),
          l.net_kPa.map((v) => f(v)).join(" / "),
        ]),
      },
    );
    if (d.frictionRequired)
      blocks.push({
        kind: "text",
        text: `Frottement inclus : ${f(d.frictionForce_kN)} kN pour le bâtiment. Répartition équivalente par hauteur et moment conservateur pris au sommet ; cette part ne constitue pas une analyse de diaphragmes.`,
      });
  }
  blocks.push(...r.limits.map((text) => ({ kind: "text" as const, text })));
  return blocks;
}
