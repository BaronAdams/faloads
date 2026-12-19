import type {
  CalculationReport,
  ReportBlock,
  ReportSelection,
  ReportStep,
} from "../report";
import type { Project } from "@/lib/storage";
import type { RCResult } from "@/lib/rc-engine";
import type { RetainingModel } from "./model";
import { retainingTypes } from "./model";
import { foundationSoilSvg } from "../foundation-drawing";
import { soilIntervals } from "../foundation-soil";
import { formatReport, reportNumber, reportParameters } from "../report-format";
import {
  numericVerification,
  verificationTable,
} from "../foundation-verification";
import { retainingSvg } from "./drawing";
import { retainingReinforcementPlan } from "./plan";
import { retainingPlotPlans } from "./plot-plan";
import { retainingPlotContext } from "./plot-detailing";
import { retainingSteelBlocks } from "./steel-report";
import { retainingMechanicalSvg, mechanicalForces } from "./mechanical";
const f = (v: number) => reportNumber(v),
  n = (v: number) => reportNumber(v, true);
export const retainingReportSteps: ReportStep[] = [
  {
    id: "model",
    title: "Données et domaine du calcul",
    description: "Type de mur, cotes, matériaux et hypothèses",
  },
  {
    id: "soil",
    title: "Terrain et données géotechniques",
    description: "Coupe des couches, essais et justifications du site",
  },
  {
    id: "actions",
    title: "Modèle mécanique, poussées et combinaisons",
    description: "Écran fictif, poids, surcharges et enveloppe ELU/ELS",
  },
  {
    id: "geo",
    title: "Vérification géotechnique",
    description: "Excentrement, portance, glissement, tassement et décision",
  },
  {
    id: "rc",
    title: "Dimensionnement Béton Armé",
    description: "Sollicitations, flexion EC2, disposition et cisaillement",
  },
  {
    id: "drawing",
    title: "Étude de ferraillage",
    description: "Coupe, faces et plan de semelle avec cartouche A4 paysage",
  },
];
export function buildRetainingReport(
  project: Project,
  m: RetainingModel,
  r: RCResult,
  selection: ReportSelection,
  author: string,
  generatedAt: string,
): CalculationReport {
  const sections: CalculationReport["sections"] = [],
    g = m.geometry,
    s = m.soil,
    l = m.loads,
    geo = r.geo;
  const txt = (text: string): ReportBlock => ({ kind: "text", text });
  const table = (
    headers: string[],
    rows: (string | number)[][],
  ): ReportBlock => ({
    kind: "table",
    headers,
    compact: true,
    rows: rows.map((row) => row.map((v) => (typeof v === "number" ? f(v) : v))),
  });
  const formula = (latex: string): ReportBlock => ({ kind: "formula", latex });
  const add = (id: string, blocks: ReportBlock[]) => {
    const detail = selection[id];
    if (detail)
      sections.push({
        id,
        title: retainingReportSteps.find((v) => v.id === id)!.title,
        detail,
        startNewPage: id === "drawing",
        blocks,
      });
  };
  const checks = (items: any[]) => ({
    ...verificationTable(
      ["Combinaison", "Critère", "Application numérique", "Unité"],
      items.map((c) => ({
        values: [
          c.element ?? "Tous cas",
          c.name,
          `${f(c.value)} ${c.relation === ">=" ? (c.ok ? "≥" : "<") : c.ok ? "≤" : ">"} ${f(c.limit)}`,
          c.unit ?? "",
        ],
        verified: c.ok,
      })),
    ),
    compact: true,
  });
  const parameters = reportParameters;
  add("model", [
    txt(
      "Référentiel : NF P94-281, NF EN 1997-1 et NF EN 1992-1-1, normes de première génération. Situations durables et transitoires, vérification géotechnique en approche 2. Calcul par mètre de mur, sauf section d’un contrefort.",
    ),
    txt(retainingTypes[g.type]),
    ...(["t", "l"].includes(g.type) ? retainingPlotContext(m).map(txt) : []),
    { kind: "svg", svg: retainingSvg(m, undefined, false, 1.6, true) },
    parameters([
      ["Hauteur H", g.height, "m"],
      ["Voile en pied", g.stem, "m"],
      ["Voile en tête", g.top, "m"],
      ["Patin", g.toe, "m"],
      ["Talon", g.heel, "m"],
      ["Largeur B", geo.width, "m"],
      ["Semelle t", g.base, "m"],
      ["Encastrement D", g.depth, "m"],
      ["Longueur L", g.length, "m"],
      ...(g.type === "counterfort"
        ? [
            ["Entraxe", g.spacing, "m"],
            ["Ép. contrefort", g.rib, "m"],
          ]
        : []),
    ]),
    parameters([
      ["Béton fck", m.materials.fck, "MPa"],
      ["Béton fcd", m.materials.fck / 1.5, "MPa"],
      ["Acier fyk", m.materials.fyk, "MPa"],
      ["Acier fyd", m.materials.fyk / 1.15, "MPa"],
      ["αcc", 1, ""],
      ["γC", 1.5, ""],
      ["γS", 1.15, ""],
      ...(["t", "l"].includes(g.type)
        ? [
            [
              "Enrobage du voile",
              m.detailing.coverStem ?? m.detailing.cover,
              "mm",
            ],
            [
              "Enrobage de la semelle",
              m.detailing.coverBase ?? m.detailing.cover,
              "mm",
            ],
          ]
        : [["Enrobage cnom", m.detailing.cover, "mm"]]),
      ["Diamètre φ", m.detailing.phi, "mm"],
      ["Granulat dg", m.detailing.aggregate, "mm"],
    ]),
    ...r.notes.map(txt),
    txt(
      "La mobilisation de la poussée active, l’homogénéité du remblai et les paramètres interprétés sont à confirmer pour le site. Les résultats sont arrondis pour la présentation ; les vérifications utilisent les valeurs non arrondies.",
    ),
  ]);
  add("soil", [
    parameters([
      ["γ remblai", s.gamma, "kN/m³"],
      ["Frottement φ′", s.phi, "°"],
      ["Pente β", s.slope, "°"],
      ["Base δa", s.delta, "°"],
      ["qnet corrigé", s.net, "kPa"],
      ["q0 initial", s.q0, "kPa"],
    ]),
    txt(
      "Origine de qnet : " +
        (s.bearingMethod === "insitu"
          ? "essais in situ."
          : "résistance drainée.") +
        " Eau et écoulement : " +
        (s.water
          ? "présence déclarée, modèle hydraulique requis."
          : "absence déclarée."),
    ),
    txt(
      "qnet est une résistance nette caractéristique fournie après interprétation géotechnique et corrections d’inclinaison et de site, prise comme borne inférieure pour toutes les combinaisons. Aucun coefficient kp/kc ni profil équivalent de résistance n’est déduit automatiquement des couches descriptives.",
    ),
    ...(s.layers.length
      ? [
          { kind: "svg" as const, svg: foundationSoilSvg(s.layers, g.depth) },
          table(
            [
              "Couche / profondeur · m",
              "γ · kN/m³",
              "pl* · kPa",
              "EM · MPa",
              "qc · kPa",
              "Essai",
            ],
            soilIntervals(s.layers).map((v) => [
              `${v.name || "Couche " + v.number} / ${f(v.top)}–${f(v.bottom)}`,
              v.weight || "Non renseigné",
              v.pressure || "Non renseigné",
              v.modulus || "Non renseigné",
              v.cone || "Non renseigné",
              v.testRef || "Non renseigné",
            ]),
          ),
        ]
      : [txt("Coupe stratigraphique et résultats d’essais non renseignés.")]),
    table(
      ["Justification externe déclarée", "Référence"],
      [
        ["qnet corrigé", s.soilReference || "Non renseignée"],
        [
          "Stabilité générale · approche 3",
          s.stabilityReference || "Non renseignée",
        ],
        [
          "Rotations / déplacements différentiels",
          s.displacementReference || "Non renseignée",
        ],
        [
          "Tassement total",
          s.settlement
            ? "Calcul Ménard ci-dessous"
            : s.settlementReference || "Non renseignée",
        ],
      ],
    ),
    txt(
      "Ces références attestent des justifications déclarées par l’utilisateur ; leur contenu n’est pas recalculé par le logiciel. Le profil de couches sous la base ne représente pas un remblai stratifié dans le modèle de poussée.",
    ),
  ]);
  const actions: ReportBlock[] = [
    txt(
      "Écran fictif vertical à l’extrémité du talon, prolongé jusqu’à la sous-face de semelle. Poussée active de Coulomb, δ = β. Pour les sections en béton armé du voile : écran réel vertical, δ = 0, sans bénéfice de compression normale.",
    ),
    formula(
      String.raw`K_a=\frac{\cos^2\varphi'}{\cos\delta\left[1+\sqrt{\frac{\sin(\varphi'+\delta)\sin(\varphi'-\beta)}{\cos\delta\cos\beta}}\right]^2},\quad K_{ah}=K_a\cos\delta,\quad K_{av}=K_a\sin\delta`,
    ),
    formula(
      String.raw`H_e=H+l_t\tan\beta+t=${n(g.height)}+${n(g.heel)}\tan(${n(s.slope)}^\circ)+${n(g.base)}=${n(geo.screenHeight)}\;\mathrm{m}`,
    ),
    table(
      ["Écran", "Ka", "Kah", "Kav"],
      [
        [
          "Fictif · GEO",
          geo.earth.total,
          geo.earth.horizontal,
          geo.earth.vertical,
        ],
        [
          "Voile réel · béton armé",
          geo.wallEarth.total,
          geo.wallEarth.horizontal,
          geo.wallEarth.vertical,
        ],
      ],
    ),
    formula(
      String.raw`P_{\gamma,h}=\tfrac12\gamma H_e^2K_{ah}=\tfrac12\times${n(s.gamma)}\times${n(geo.screenHeight)}^2\times${n(geo.earth.horizontal)}=${n(0.5 * s.gamma * geo.screenHeight ** 2 * geo.earth.horizontal)}\;\mathrm{kN/m}`,
    ),
    formula(
      String.raw`P_{q,h}=qH_eK_{ah}=${n(l.variable)}\times${n(geo.screenHeight)}\times${n(geo.earth.horizontal)}=${n(l.variable * geo.screenHeight * geo.earth.horizontal)}\;\mathrm{kN/m}`,
    ),
    {
      kind: "svg",
      width: 490,
      svg: retainingMechanicalSvg(m, r, undefined, false, 1.15),
    },
    txt(
      "Modèle mécanique à l’ELS caractéristique : poids et poussées à leurs points d’application, distributions de pression et réactions sous la semelle. Les flèches ponctuelles représentent les résultantes des distributions correspondantes ; elles ne constituent pas des actions supplémentaires.",
    ),
    table(
      ["Repère et action", "V · kN/m", "H · kN/m", "x · m", "z · m"],
      mechanicalForces(r).map((a) => [
        a.id + " · " + a.name,
        a.V,
        a.H,
        a.x,
        a.z,
      ]),
    ),
    txt(
      "V est positif vers le bas. M est pris au centre de la base, positif vers le patin (x = 0). Poussée du sol à He/3 et de surcharge à He/2. Le poids du sol porté et la poussée de ce même sol restent corrélés. Béton : 25 kN/m³ ; volume des contreforts soustrait du sol déplacé. Butée aval et cohésion favorables non créditées.",
    ),
    formula(
      String.raw`V_d=\sum_j\gamma_jV_{k,j},\quad H_d=\sum_j\gamma_jH_{k,j},\quad M_d=\sum_j\gamma_jM_{k,j}`,
    ),
    txt(
      "ELU fondamentaux : chaque source permanente prend 1,00 ou 1,35 ; la variable prend 0 ou 1,50. Enveloppe complète des pondérations corrélées. ELS caractéristique : G + Q ; ELS quasi-permanent : G + ψ2 Q, avec ψ2 = " +
        f(l.psi2) +
        ".",
    ),
    table(
      [
        "Cas",
        "γ béton",
        "γ sol",
        "γ g",
        "γ q",
        "V · kN/m",
        "H · kN/m",
        "M · kN·m/m",
        "e · m",
      ],
      geo.rows.map((v: any) => [v.label, ...v.factors, v.V, v.H, v.M, v.e]),
    ),
  ];
  add("actions", actions);
  const geob: ReportBlock[] = [
    txt(
      "NF P94-281 : excentrement, portance et glissement avant le dimensionnement en béton armé. ie ≥ 1/15 à l’ELU et ie ≥ 1/2 aux ELS. Au-delà de |e| = B/3, des précautions supplémentaires sont requises et la vérification est suspendue dans le domaine retenu.",
    ),
    formula(String.raw`e=M_d/V_d,\quad B'=B-2|e|,\quad i_e=B'/B`),
    formula(
      String.raw`V_d-R_0\le R_{v,d}=\frac{B'q_{net}}{\gamma_{R,v}\gamma_{R,d,v}},\quad R_0=Bq_0`,
    ),
    txt(
      `γR,v = 1,40 à l’ELU, 2,30 aux ELS. γR,d,v = ${s.bearingMethod === "insitu" ? "1,00 (in situ)" : "1,70 (drainé)"}. Le qnet fourni est déjà corrigé ; les coefficients ne sont pas appliqués une seconde fois.`,
    ),
    formula(
      String.raw`|H_d|\le R_{h,d}=\frac{V_d\tan\delta_a}{1.10\times0.90}`,
    ),
    txt(
      "Contact élastique : σ = V/B (1 ± 6e/B) si |e| ≤ B/6. Au-delà, zone comprimée triangulaire de longueur 3(B/2 − |e|), sans traction. Ce diagramme sert à intégrer les sollicitations de la semelle ; la portance utilise séparément B′.",
    ),
    table(
      [
        "Cas",
        "B′ · m",
        "Contact · %",
        "σ patin · kPa",
        "σ talon · kPa",
        "σmax · kPa",
      ],
      geo.rows.map((v: any) => [
        v.label,
        v.effective,
        100 * v.contact,
        v.left,
        v.right,
        v.peak,
      ]),
    ),
  ];
  const worst = new Map<string, any>();
  for (const c of geo.checks) {
    const old = worst.get(c.name);
    if (
      !old ||
      (c.relation === ">=" ? -1 : 1) * (c.value - c.limit) >
        (old.relation === ">=" ? -1 : 1) * (old.value - old.limit)
    )
      worst.set(c.name, c);
  }
  if (selection.geo === "full") {
    const port = worst.get("Portance nette");
    const row = geo.rows.find((v: any) => v.label === port?.element);
    if (row)
      geob.push({
        kind: "calculation",
        title: "Portance nette · combinaison dimensionnante",
        reference: "NF P94-281 · portance",
        explanation:
          "Largeur efficace et résistance nette pour le torseur concomitant. Le qnet est fourni déjà corrigé.",
        formula: String.raw`e=M_d/V_d,\quad B'=B-2|e|,\quad V_d-Bq_0\le\frac{B'q_{net}}{\gamma_{R,v}\gamma_{R,d,v}}`,
        substitution: String.raw`e=\frac{${n(row.M)}}{${n(row.V)}}=${n(row.e)},\quad B'=${n(geo.width)}-2\times|${n(row.e)}|=${n(row.effective)}\;\mathrm{m}`,
        result: String.raw`V_d-R_0=${n(row.V)}-${n(geo.width)}\times${n(s.q0)}=${n(row.V - row.R0)},\quad R_{v,d}=\frac{${n(row.effective)}\times${n(s.net)}}{${n(row.ultimate ? 1.4 : 2.3)}\times${n(s.bearingMethod === "insitu" ? 1 : 1.7)}}=${n(row.resistance)}\;\mathrm{kN/m}`,
        conclusion: row.label + " · " + (port.ok ? "Vérifié" : "Non vérifié"),
      });
    const slip = worst.get("Glissement drainé");
    const slide = geo.rows.find((v: any) => v.label === slip?.element);
    if (slide)
      geob.push({
        kind: "calculation",
        title: "Glissement drainé · combinaison dimensionnante",
        reference: "NF P94-281 · glissement drainé",
        explanation:
          "Effort normal favorable concomitant, sans cohésion ni butée aval.",
        formula: String.raw`|H_d|\le R_{h,d}=\frac{V_d\tan\delta_a}{\gamma_{R,h}\gamma_{R,d,h}}`,
        substitution: String.raw`R_{h,d}=\frac{${n(slide.V)}\tan(${n(s.delta)}^\circ)}{1.10\times0.90}=${n(slide.sliding)}\;\mathrm{kN/m}`,
        result: String.raw`|H_d|=${n(Math.abs(slide.H))}\;\mathrm{kN/m}`,
        conclusion: slide.label + " · " + (slip.ok ? "Vérifié" : "Non vérifié"),
      });
  }
  for (const c of worst.values())
    geob.push(
      {
        kind: "heading",
        text: `${c.name} · ${c.element ?? "ELS quasi-permanent"}`,
      },
      numericVerification(
        c.name,
        c.relation === ">=" ? c.limit : c.value,
        c.relation === ">=" ? c.value : c.limit,
        c.unit,
      ),
    );
  const key = geo.key;
  geob.push(
    { kind: "heading", text: "Examen du besoin d’une bêche" },
    txt(
      "La stabilité est d’abord vérifiée sans bêche et sans résistance frontale favorable. Le cas ci-dessous maximise le déficit de résistance au glissement parmi toutes les combinaisons ELU.",
    ),
    formula(
      String.raw`R_{compl,req}=\max(0;|H_d|-R_{h,d})=\max(0;${n(key.demand)}-${n(key.resistance)})=${n(key.additional)}\;\mathrm{kN/m}`,
    ),
    {
      ...verificationTable(
        ["Cas critique", "Glissement sans bêche", "Conclusion"],
        [
          {
            values: [
              key.case,
              `${f(key.demand)} ${key.sliding_ok ? "≤" : ">"} ${f(key.resistance)} kN/m`,
              key.conclusion,
            ],
            verified: key.sliding_ok,
          },
        ],
      ),
      compact: true,
    },
    txt(
      "NF EN 1997-1 §9.3.1(8) : une bêche impose l’étude du plan de rupture incliné passant par sa base. La butée mobilisable, sa pérennité et les déplacements compatibles sont à justifier ; aucune résistance de bêche n’est créditée par le présent contrôle.",
    ),
  );
  geob.push(
    checks(selection.geo === "full" ? geo.checks : [...worst.values()]),
  );
  if (geo.settlement) {
    const a = geo.settlement;
    geob.push(
      txt(
        "Tassement Ménard final à l’ELS quasi-permanent, largeur effective B′ ; les modules équivalents sont interprétés par l’utilisateur. Ec et Ed sont en MPa, q en kPa : les expressions ci-dessous donnent directement des mm.",
      ),
      table(
        [
          "Ec · MPa",
          "Ed · MPa",
          "α",
          "q initial · kPa",
          "q QP · kPa",
          "B′ · m",
        ],
        [[s.Ec, s.Ed, s.alpha, s.initial, a.q, a.effectiveWidth]],
      ),
      formula(
        String.raw`s_c=\frac{\alpha(q-q_{init})\lambda_c B'}{9E_c}=\frac{${n(s.alpha)}(${n(a.q)}-${n(s.initial)})${n(a.lc)}\times${n(a.effectiveWidth)}}{9\times${n(s.Ec)}}=${n(a.sc)}\;\mathrm{mm}`,
      ),
      formula(
        String.raw`s_d=\frac{2(q-q_{init})B_0}{9E_d}\left(\frac{\lambda_d B'}{B_0}\right)^\alpha=\frac{2(${n(a.q)}-${n(s.initial)})0.60}{9\times${n(s.Ed)}}\left(\frac{${n(a.ld)}\times${n(a.effectiveWidth)}}{0.60}\right)^{${n(s.alpha)}}=${n(a.sd)}\;\mathrm{mm},\quad B_0=0.60\;\mathrm{m}`,
      ),
      numericVerification("Tassement total", a.total, s.allowable, "mm"),
    );
  }
  geob.push(
    ...geo.pending.map(txt),
    txt(
      geo.ok
        ? "Décision géotechnique : contrôles calculés vérifiés et références externes déclarées. Dimensionnement Béton Armé autorisé dans le domaine décrit."
        : "Décision géotechnique : incomplète ou défavorable. Aucun dimensionnement en béton armé n’est effectué.",
    ),
  );
  add("geo", geob);
  add("rc", retainingSteelBlocks(m, r, selection.rc === "full"));
  if (selection.drawing) {
    const drawb: ReportBlock[] = geo.ok
      ? (m.geometry.type === "t" || m.geometry.type === "l"
          ? retainingPlotPlans(m, r, project.name, author, generatedAt)
          : [
              retainingReinforcementPlan(
                m,
                r,
                project.name,
                author,
                generatedAt,
              ),
            ]
        ).map(
          (plan) =>
            ({
              kind: "plan",
              plan,
            }) as ReportBlock,
        )
      : [
          txt(
            "Pas de plan de ferraillage : décision géotechnique défavorable ou incomplète.",
          ),
        ];
    add("drawing", drawb);
  }
  if (!sections.length)
    throw Error("Sélectionnez au moins une étape pour votre note.");
  return formatReport({
    project: project.name,
    type: "Mur de soutènement en Béton Armé",
    generatedAt,
    author,
    method: "NF P94-281 · Coulomb drainé · EC2 · domaine limité déclaré",
    sections,
  });
}
