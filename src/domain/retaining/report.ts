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
import { retainingSvg } from "./drawing";
import { foundationSoilSvg } from "../foundation-drawing";
import { soilIntervals } from "../foundation-soil";
import { formatReport, reportNumber } from "../report-format";
import {
  numericVerification,
  verificationTable,
} from "../foundation-verification";
import { drawing } from "../rc/plans";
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
    title: "Poussées et combinaisons",
    description: "Écran fictif, poids, surcharges et enveloppe ELU/ELS",
  },
  {
    id: "geo",
    title: "Vérification géotechnique",
    description: "Excentrement, portance, glissement, tassement et décision",
  },
  {
    id: "rc",
    title: "Dimensionnement BA",
    description: "Sollicitations, flexion EC2, disposition et cisaillement",
  },
  {
    id: "drawing",
    title: "Étude de ferraillage",
    description: "Coupe et nomenclature avec cartouche A4 paysage",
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
  const checks = (items: any[]) =>
    verificationTable(
      ["Combinaison / section", "Critère", "Application numérique", "Unité"],
      items.map((c) => ({
        values: [
          c.element ?? "Tous cas",
          c.name,
          `${f(c.value)} ${c.relation === ">=" ? (c.ok ? "≥" : "<") : c.ok ? "≤" : ">"} ${f(c.limit)}`,
          c.unit ?? "",
        ],
        verified: c.ok,
      })),
    );
  add("model", [
    txt(
      "Sources : Cerema, Application de la NF P94-281 aux murs de soutènement, mai 2017 ; ADETS, Chapitre 5 — Les murs de soutènement, mai 2015. Flexion : EN 1992-1-1, moteur Poutre de CaliSigma (première génération). Les coefficients ne sont pas ceux des semelles de bâtiment.",
    ),
    table(
      ["Géométrie", "Valeur", "Unité"],
      [
        ["Type", retainingTypes[g.type], ""],
        ["Hauteur H", g.height, "m"],
        ["Voile en pied / tête", `${f(g.stem)} / ${f(g.top)}`, "m"],
        ["Patin / talon", `${f(g.toe)} / ${f(g.heel)}`, "m"],
        ["Largeur B", geo.width, "m"],
        ["Semelle / encastrement", `${f(g.base)} / ${f(g.depth)}`, "m"],
        ["Longueur", g.length, "m"],
        ...(g.type === "counterfort"
          ? [
              [
                "Entraxe / épaisseur contreforts",
                `${f(g.spacing)} / ${f(g.rib)}`,
                "m",
              ] as (string | number)[],
            ]
          : []),
      ],
    ),
    table(
      ["Matériau / disposition", "Valeur", "Unité"],
      [
        [
          "fck / fcd",
          `${f(m.materials.fck)} / ${f(m.materials.fck / 1.5)}`,
          "MPa",
        ],
        [
          "fyk / fyd",
          `${f(m.materials.fyk)} / ${f(m.materials.fyk / 1.15)}`,
          "MPa",
        ],
        ["αcc / γC / γS", "1 / 1,50 / 1,15", ""],
        [
          "Enrobage / diamètre / granulat",
          `${f(m.detailing.cover)} / ${m.detailing.phi} / ${f(m.detailing.aggregate)}`,
          "mm",
        ],
      ],
    ),
    ...r.notes.map(txt),
    { kind: "svg", svg: retainingSvg(m, r) },
    txt(
      "Calcul par mètre de mur, sauf section propre d’un contrefort. Le mur poids est en béton armé. La mobilisation de la poussée active, l’homogénéité du remblai et les paramètres interprétés sont à confirmer pour le site. Les valeurs affichées sont arrondies, les décisions utilisent les valeurs non arrondies.",
    ),
  ]);
  add("soil", [
    table(
      ["Donnée", "Valeur", "Unité"],
      [
        ["γ du remblai", s.gamma, "kN/m³"],
        [
          "φ′ / pente β / δa",
          `${f(s.phi)} / ${f(s.slope)} / ${f(s.delta)}`,
          "°",
        ],
        ["qnet corrigé", s.net, "kPa"],
        ["q0 au niveau de la base", s.q0, "kPa"],
        [
          "Origine de qnet",
          s.bearingMethod === "insitu"
            ? "Essais in situ"
            : "Résistance drainée",
          "",
        ],
        [
          "Eau / écoulement",
          s.water
            ? "Présence : modèle complémentaire requis"
            : "Absence déclarée",
          "",
        ],
      ],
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
      "Écran fictif vertical à l’extrémité du talon, prolongé jusqu’à la sous-face de semelle. Direction de poussée δ = β. Coulomb à coin plan, distinct des tables de Kérisel-Absi du guide. Pour les sections BA du voile, écran réel vertical avec δ = 0, sans bénéfice de compression normale.",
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
          "Voile réel · BA",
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
    table(
      ["Source caractéristique", "V · kN/m", "H · kN/m", "M · kN·m/m"],
      geo.actions.map((v: any) => [v.name, v.V, v.H, v.M]),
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
        "γ béton / sol / g / q",
        "V · kN/m",
        "H · kN/m",
        "M · kN·m/m",
        "e · m",
      ],
      geo.rows.map((v: any) => [
        v.label,
        v.factors.map(f).join(" / "),
        v.V,
        v.H,
        v.M,
        v.e,
      ]),
    ),
  ];
  add("actions", actions);
  const geob: ReportBlock[] = [
    txt(
      "Cerema §§5–7 : excentrement, portance et glissement avant le BA. ie ≥ 1/15 à l’ELU et ie ≥ 1/2 aux ELS. Une alerte complémentaire au-delà de B/3 est traitée conservativement comme un échec dans ce domaine.",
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
        reference: "Cerema 2017, chap.4, pp.43–55",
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
        reference: "Cerema 2017, chap.5, pp.56–58",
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
        ? "Décision géotechnique : contrôles calculés vérifiés et références externes déclarées. Dimensionnement BA autorisé dans le domaine décrit."
        : "Décision géotechnique : incomplète ou défavorable. Aucun dimensionnement BA n’est effectué.",
    ),
  );
  add("geo", geob);
  const rcb: ReportBlock[] = [];
  if (!geo.ok)
    rcb.push(
      txt(
        "Dimensionnement BA suspendu. Corriger les contrôles du sol et compléter les références requises.",
      ),
    );
  else {
    rcb.push(
      txt(
        "Même moteur de flexion que le projet Poutre BA, sans les abaques synthétiques du document ADETS. Bandes de 1 m : voile en pied, à H/3, H/2 et 2H/3 ; patin et talon aux nus du voile. Efforts ELU enveloppés sur toutes les combinaisons ; ELS caractéristique. Cisaillement sans réduction favorable à proximité de l’appui.",
      ),
      formula(
        String.raw`M_{voile}(z)=K_{ah,voile}\left(\gamma_G\gamma\frac{(H-z)^3}{6}+(\gamma_g g+\gamma_q q)\frac{(H-z)^2}{2}\right)`,
      ),
      formula(
        String.raw`M_{semelle}=\int_a^b[p_{sol}(x)-p_{desc}(x)]|x-x_{nu}|\,dx,\quad V_{semelle}=\int_a^b[p_{sol}(x)-p_{desc}(x)]\,dx`,
      ),
      txt(
        "La face tendue est inversée si nécessaire ; une section supplémentaire est produite en cas d’inversion de flexion. Intégration numérique par 240 sous-intervalles. Les aciers comprimés éventuels sont calculés par le moteur de flexion ; aucun bénéfice de l’effort normal du voile n’est crédité.",
      ),
    );
    for (const sec of r.reinforcement.sections) {
      const t = sec.trace;
      rcb.push(
        { kind: "heading", text: sec.label },
        txt(
          sec.face +
            ` · largeur ${f(sec.width)} m, épaisseur ${f(sec.thickness)} m.`,
        ),
        table(
          ["MEd · kN·m", "Mser · kN·m", "VEd · kN", "d · m", "d′ · m"],
          [[sec.M, sec.Ms, sec.V, t.d_mm / 1000, t.dp_mm / 1000]],
        ),
      );
      if (selection.rc === "full")
        rcb.push(
          formula(
            String.raw`\mu=\frac{M_{Ed}}{bd^2f_{cd}}=\frac{${n(sec.M)}\times10^6}{${n(sec.width * 1000)}\times${n(t.d_mm)}^2\times${n(m.materials.fck / 1.5)}}=${n(t.mu)},\quad\mu_{lim}=${n(t.mu_limit)}`,
          ),
          formula(
            String.raw`\alpha=${n(t.alpha)},\quad z=${n(t.z_mm / 1000)}\;\mathrm{m},\quad A_{s,calc}=${n(t.As1_calc_mm2 / 100)}\;\mathrm{cm^2},\quad A'_{s,calc}=${n(t.As2_calc_mm2 / 100)}\;\mathrm{cm^2}`,
          ),
          formula(
            String.raw`A_{s,min}=\max\left(0.26\frac{f_{ctm}}{f_{yk}}bd;\,0.0013bd\right)=${n(t.As_min_mm2 / 100)}\;\mathrm{cm^2}`,
          ),
        );
      if (selection.rc === "full")
        rcb.push(
          formula(
            String.raw`\mu_c=\min(\mu;\mu_{lim}),\quad\alpha=\frac{1-\sqrt{1-2\mu_c}}{0.8}=${n(t.alpha)}`,
          ),
          formula(
            Math.min(t.mu, t.mu_limit) <= 0.225
              ? String.raw`z=d(1-0.6\mu_c)=${n(t.d_mm)}(1-0.6\times${n(Math.min(t.mu, t.mu_limit))})=${n(t.z_mm)}\;\mathrm{mm}`
              : String.raw`z=d(1-0.4\alpha)=${n(t.d_mm)}(1-0.4\times${n(t.alpha)})=${n(t.z_mm)}\;\mathrm{mm}`,
          ),
          formula(
            t.As2_calc_mm2 === 0
              ? String.raw`A_{s,calc}=\frac{M_{Ed}}{z\sigma_s}=\frac{${n(sec.M)}\times10^6}{${n(t.z_mm)}\times${n(t.sigma_s_MPa)}}=${n(t.As1_calc_mm2)}\;\mathrm{mm^2}`
              : String.raw`A'_s=\frac{M_{Ed}-M_{lim}}{(d-d')\sigma'_s}=${n(t.As2_calc_mm2)}\;\mathrm{mm^2},\quad A_s=\frac{M_{lim}}{z\sigma_s}+A'_s\frac{\sigma'_s}{\sigma_s}=${n(t.As1_calc_mm2)}\;\mathrm{mm^2}`,
          ),
        );
      rcb.push(
        table(
          ["Nappe", "Disposition", "As · cm²", "Espacement · cm"],
          [
            [
              "Principale",
              `${sec.main.count} HA${sec.main.phi}${sec.width === 1 ? "/m" : ""}`,
              sec.main.area_mm2 / 100,
              sec.main.spacing / 10,
            ],
            [
              "Face opposée",
              `${sec.opposite.count} HA${sec.opposite.phi}${sec.width === 1 ? "/m" : ""}`,
              sec.opposite.area_mm2 / 100,
              sec.opposite.spacing / 10,
            ],
            [
              "Répartition",
              `${sec.secondary.count} HA${sec.secondary.phi}${sec.width === 1 ? "/m" : ""}`,
              sec.secondary.area_mm2 / 100,
              sec.secondary.spacing / 10,
            ],
          ],
        ),
        txt(
          "Nappes opposées et répartition : au moins 20 % de la nappe principale et 0,001 b h. Espacement maximal retenu : min(250 mm ; 2h). Enveloppe constructive à compléter par les détails spécifiques du mur.",
        ),
        checks(sec.checks),
      );
      if (selection.rc === "full")
        rcb.push(
          formula(
            String.raw`V_{Rd,c}=\max\left[\frac{0.18}{\gamma_C}k(100\rho_l f_{ck})^{1/3};\,0.035k^{3/2}\sqrt{f_{ck}}\right]bd=${n(sec.shear.VRdc_kN)}\;\mathrm{kN}`,
          ),
          txt(
            `ELS : section ${sec.service.cracked ? "fissurée" : "non fissurée"} ; contraintes béton et acier confrontées à 0,60 fck et 0,80 fyk. Ce contrôle ne remplace pas le calcul de l’ouverture des fissures.`,
          ),
          formula(
            String.raw`l_{bd}=\max\left(\frac{\phi\sigma_{sd}}{4f_{bd}};\,10\phi;\,100\right)=${n(sec.anchorage)}\;\mathrm{mm},\quad f_{bd}=2.25\times0.70f_{ctm}/1.50`,
          ),
          txt(
            "Bonnes conditions d’adhérence à confirmer, α1…α5 = 1 sans réduction favorable. Longueur requise seulement : place disponible, crochets, recouvrements et nœuds non validés.",
          ),
        );
    }
  }
  rcb.push(
    ...r.limits.map(txt),
    txt(
      "Dossier partiel : ces vérifications ne constituent pas un plan d’exécution validé.",
    ),
  );
  add("rc", rcb);
  const drawb: ReportBlock[] = [{ kind: "svg", svg: retainingSvg(m, r) }];
  if (geo.ok)
    drawb.push({
      kind: "plan",
      plan: reinforcementPlan(m, r, project.name, author, generatedAt),
    });
  else
    drawb.push(
      txt(
        "Pas de plan de ferraillage : décision géotechnique défavorable ou incomplète.",
      ),
    );
  add("drawing", drawb);
  if (!sections.length)
    throw Error("Sélectionnez au moins une étape pour votre note.");
  return formatReport({
    project: project.name,
    type: "Mur de soutènement BA",
    generatedAt,
    author,
    method: "NF P94-281 · Coulomb drainé · EC2 · domaine limité déclaré",
    sections,
  });
}
function reinforcementPlan(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
) {
  const g = m.geometry,
    B = r.geo.width;
  const p = drawing(
    "Mur de soutènement · étude de ferraillage",
    "MS-01",
    "Coupe proportionnelle",
    { project, author, date: new Date(date).toLocaleDateString("fr-FR") },
  );
  const scale = Math.min(90 / B, 105 / (g.height + g.base)),
    x = (v: number) => 20 + v * scale,
    y = (v: number) => 145 - v * scale,
    b = g.toe + g.stem;
  p.line([
    [x(0), y(0)],
    [x(B), y(0)],
    [x(B), y(g.base)],
    [x(b), y(g.base)],
    [x(b), y(g.base + g.height)],
    [x(b - g.top), y(g.base + g.height)],
    [x(g.toe), y(g.base)],
    [x(0), y(g.base)],
    [x(0), y(0)],
  ]);
  p.text(20, 30, "Coupe · nappes schématiques, ancrages à détailler", 2.4);
  const c = m.detailing.cover / 1000;
  p.line(
    [
      [x(b - c), y(g.base + c)],
      [x(b - c), y(g.base + g.height - c)],
    ],
    "STEEL",
  );
  p.line(
    [
      [x(g.toe + c), y(g.base + c)],
      [x(b - g.top + c), y(g.base + g.height - c)],
    ],
    "COMPRESSION",
  );
  if (g.toe > 2 * c)
    p.line(
      [
        [x(c), y(c)],
        [x(g.toe), y(c)],
      ],
      "STEEL",
    );
  if (g.heel > 2 * c)
    p.line(
      [
        [x(b), y(g.base - c)],
        [x(B - c), y(g.base - c)],
      ],
      "STEEL",
    );
  if (g.type === "counterfort")
    p.line(
      [
        [x(b), y(g.base + g.height)],
        [x(B), y(g.base)],
      ],
      "CONCRETE",
      true,
    );
  p.dim(x(0), x(B), 155, `B = ${f(B)} m`);
  let yy = 32;
  for (const sec of r.reinforcement.sections) {
    p.text(132, yy, sec.label, 2.6);
    p.text(
      132,
      yy + 5,
      `${sec.main.count} HA${sec.main.phi}${sec.width === 1 ? "/m" : ""} / ${f(sec.main.spacing / 10)} cm · ${sec.face}`,
      2.1,
    );
    yy += 15;
  }
  p.text(
    132,
    160,
    `Enrobage ${f(m.detailing.cover)} mm · détails et bielles-tirants à compléter`,
    2.1,
  );
  return p.plan;
}
