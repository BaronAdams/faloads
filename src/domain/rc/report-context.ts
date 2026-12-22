import type { ReportBlock } from "../report";
import type { RCModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { reportNumber } from "../report-format";
import { structuralReportSketch } from "./report-diagrams";
import { materialDetails, normativeBasis } from "./report-details";
const t = (b: ReportBlock[], text: string) => b.push({ kind: "text", text });
const h = (b: ReportBlock[], text: string) => b.push({ kind: "heading", text });
const table = (b: ReportBlock[], headers: string[], rows: unknown[][]) =>
  b.push({
    kind: "table",
    headers,
    rows: rows.map((row) =>
      row.map((v) =>
        typeof v === "number"
          ? reportNumber(v)
          : v == null
            ? "Non renseigné"
            : String(v),
      ),
    ),
  });
const formula = (b: ReportBlock[], latex: string) =>
  b.push({ kind: "formula", latex });
const concreteClass: Record<number, number> = {
  12: 15,
  16: 20,
  20: 25,
  25: 30,
  30: 37,
  35: 45,
  40: 50,
  45: 55,
  50: 60,
};

export function generalReportData(
  b: ReportBlock[],
  m: RCModel,
  r: RCResult,
  full: boolean,
) {
  const doc = m.documentation ?? {},
    col = m.kind === "rc-column";
  table(
    b,
    ["Identification", "Donnée du projet"],
    [
      ["Repère", doc.reference || "Non renseigné"],
      ["Niveau", doc.level || "Non renseigné"],
      ["File / axes", doc.grid || "Non renseigné"],
      ["Localisation", doc.location || "Non renseignée"],
      [
        "Schéma mécanique",
        col
          ? m.geometry.braced
            ? "Poteau contreventé"
            : "Console / mât isolé"
          : m.spans.length > 1
            ? "Poutre continue"
            : "Travée simple",
      ],
      [
        "Annexe nationale / édition",
        doc.nationalAnnex ||
          "À confirmer — valeurs recommandées du profil EC2 de l’application",
      ],
    ],
  );
  t(
    b,
    "Références : EN 1990 (bases de calcul), EN 1991 (actions), EN 1992-1-1 de première génération. Les valeurs de l’annexe nationale déclarée doivent être confrontées aux coefficients effectivement utilisés ci-dessous.",
  );
  table(
    b,
    ["Matériau", "Caractéristique", "Valeur"],
    [
      [
        "Béton",
        "Classe",
        concreteClass[m.materials.fck]
          ? `C${m.materials.fck}/${concreteClass[m.materials.fck]}`
          : "fck fourni, classe à confirmer",
      ],
      ["Béton", "fck (MPa)", m.materials.fck],
      ["Béton", "γc", 1.5],
      ["Béton", "fcd (MPa)", r.materials.fcd],
      [
        "Béton",
        "Ecm (MPa)",
        !col && m.serviceability?.Ecm_MPa
          ? m.serviceability.Ecm_MPa
          : 22000 * ((m.materials.fck + 8) / 10) ** 0.3,
      ],
      [
        "Acier",
        "Nuance",
        col
          ? m.materials.steelClass
            ? `S${m.materials.fyk}${m.materials.steelClass}`
            : `S${m.materials.fyk} — ductilité à confirmer`
          : `B${m.materials.fyk}${m.materials.steelClass}`,
      ],
      ["Acier", "fyk (MPa)", m.materials.fyk],
      ["Acier", "γs", 1.15],
      ["Acier", "fyd (MPa)", r.materials.fyd],
      [
        "Acier",
        "Diagramme",
        col || m.materials.diagram === "horizontal"
          ? "Palier horizontal"
          : "Palier incliné",
      ],
    ],
  );
  h(b, "Durabilité et enrobage nominal");
  table(
    b,
    ["Donnée", "Valeur"],
    [
      [
        "Classe d’exposition",
        col ? doc.exposure || "Non renseignée" : m.materials.exposure,
      ],
      ["Classe structurale", doc.structuralClass || "Non renseignée"],
      ["cmin,dur fourni (mm)", doc.cminDur_mm ?? "Non renseigné"],
      ["Tolérance Δcdev (mm)", m.detailing.coverDev_mm],
      ["cnom retenu (mm)", m.detailing.cnom_mm],
    ],
  );
  const c = r.cover;
  if (full && c) {
    b.push({
      kind: "calculation",
      title: "Enrobage minimal et nominal requis",
      reference: "EC2 4.4.1 ; cmin,dur fourni pour le projet",
      explanation:
        "Le diamètre réel maximal fixe le minimum d’adhérence. Le minimum de durabilité doit provenir de la table et des corrections de l’annexe applicable ; il n’est pas déduit automatiquement d’une simple classe d’exposition.",
      formula:
        "c_{min}=\\max(c_{min,b};c_{min,dur};10),\\quad c_{nom,req}=c_{min}+\\Delta c_{dev}",
      substitution: c.verified
        ? `c_{nom,req}=\\max(${reportNumber(c.cmin_b_mm, true)};${reportNumber(c.cmin_dur_mm, true)};10)+${reportNumber(c.delta_mm, true)}`
        : `c_{min,b}=${reportNumber(c.cmin_b_mm, true)}\\,\\mathrm{mm},\\quad\\Delta c_{dev}=${reportNumber(c.delta_mm, true)}\\,\\mathrm{mm}`,
      result: c.verified
        ? `c_{nom,req}=${reportNumber(c.required_mm, true)}\\,\\mathrm{mm},\\quad c_{nom,prov}=${reportNumber(c.provided_mm, true)}\\,\\mathrm{mm}`
        : `c_{nom,prov}=${reportNumber(c.provided_mm, true)}\\,\\mathrm{mm}`,
      conclusion: c.verified
        ? "Contrôle avec cmin,dur saisi ; les corrections de durabilité restent à confirmer selon l’annexe."
        : "Durabilité non vérifiée : cmin,dur et sa justification ne sont pas renseignés.",
    });
    table(
      b,
      ["Vérification", "Statut"],
      [
        [
          "Enrobage vis-à-vis de cmin,dur fourni",
          c.verified ? (c.ok ? "Satisfait" : "Non satisfait") : "Non vérifié",
        ],
      ],
    );
  }
  t(
    b,
    "Les tableaux et résultats usuels sont arrondis à trois décimales. Les applications numériques conservent davantage de chiffres lorsque nécessaire pour les aires et les différences de forces. Les petites valeurs utilisent une notation scientifique ; les calculs et verdicts gardent leur précision interne complète.",
  );
  if (full) {
    normativeBasis(b, col);
    materialDetails(b, m, r);
  }
}

export function geometryReportData(
  b: ReportBlock[],
  m: RCModel,
  r: RCResult,
  full: boolean,
) {
  if (m.kind === "rc-beam") {
    table(
      b,
      ["Dimension", "Valeur"],
      [
        ["Section", m.section.type === "t" ? "En T" : "Rectangulaire"],
        ["bw (m)", m.section.bw_cm / 100],
        ["h (m)", m.section.h_cm / 100],
        ...(m.section.type === "t"
          ? [
              ["beff (m)", m.section.beff_cm / 100],
              ["hf (m)", m.section.hf_cm / 100],
            ]
          : []),
      ],
    );
    table(
      b,
      ["Travée", "ln (m)", "leff (m)", "d de calcul (m)", "d réel (m)"],
      m.spans.map((s, i) => [
        s.name,
        s.ln_m,
        r.effective_lengths_m[i],
        r.spans[i].d_mm / 1000,
        r.spans[i].actual_d_mm / 1000,
      ]),
    );
    if (full) {
      formula(b, "l_{eff}=l_n+\\min(t_g/2;h/2)+\\min(t_d/2;h/2)");
      formula(
        b,
        "d_{est}=\\min[0.9h;h-(c_{nom}+\\phi_t+\\phi_l/2)],\\quad d_{reel}=h-\\frac{\\sum A_{si}y_i}{\\sum A_{si}}",
      );
      t(
        b,
        "La section est une donnée du projet. Le centre de gravité des lits réellement retenus est vérifié après choix des barres ; une baisse de hauteur utile entraîne une nouvelle itération de résistance.",
      );
    }
  } else {
    const circle = m.section.type === "circ",
      Ac = circle
        ? (Math.PI * m.section.a_cm ** 2) / 4
        : m.section.b_cm * m.section.h_cm;
    table(
      b,
      ["Dimension", "Valeur"],
      circle
        ? [
            ["Section", "Circulaire"],
            ["D (m)", m.section.a_cm / 100],
            ["Ac (cm²)", Ac],
          ]
        : [
            ["b (m)", m.section.b_cm / 100],
            ["h (m)", m.section.h_cm / 100],
            ["Ac (cm²)", Ac],
          ],
    );
    const rows = ["y", "z"].map((p) => {
      const geom = r.geometry?.[`plane_${p}`],
        dim =
          (geom?.dim_cm ??
            (circle
              ? m.section.a_cm
              : p === "y"
                ? m.section.h_cm
                : m.section.b_cm)) / 100,
        i = dim / (circle ? 4 : Math.sqrt(12)),
        l0 =
          geom?.l0_m ??
          (circle
            ? r.final_slenderness.lam * i
            : Math.max(m.geometry.l0y_m, m.geometry.l0z_m));
      return [p, l0, i, geom?.lambda ?? l0 / i];
    });
    table(b, ["Plan", "l0 (m)", "i (m)", "λ"], rows);
    table(
      b,
      ["Liaisons", "Valeur"],
      [
        ["Hauteur libre (m)", m.geometry.l_m],
        [
          "Conditions d’extrémité",
          m.geometry.effective === "frame"
            ? "Deux planchers ; nœuds non déplaçables"
            : m.geometry.effective === "lengths"
              ? "Longueurs imposées, appuis à préciser"
              : {
                  articule_articule: "Articulé – articulé",
                  encastre_articule: "Encastré – articulé",
                  encastre_encastre: "Encastré – encastré",
                  encastre_libre: "Encastré – libre",
                  encastre_guide: "Encastré – guidé",
                }[m.geometry.end_conditions],
        ],
        [
          "Origine de l0",
          {
            end: "Liaisons d’extrémité",
            lengths: "Longueurs efficaces imposées",
            frame: "Poteau entre 2 planchers — EC2 5.15",
          }[m.geometry.effective],
        ],
        ["Structure contreventée", m.geometry.braced ? "Oui" : "Non"],
      ],
    );
    if (m.geometry.effective === "frame") {
      table(
        b,
        ["Souplesse d’extrémité", "Valeur"],
        [
          ["k₁", m.geometry.k1],
          ["k₂", m.geometry.k2],
        ],
      );
      formula(
        b,
        "l_0=0.5l\\sqrt{\\left(1+\\frac{k_1}{0.45+k_1}\\right)\\left(1+\\frac{k_2}{0.45+k_2}\\right)}",
      );
      formula(
        b,
        `l_0=0.5\\times ${m.geometry.l_m}\\sqrt{(1+${m.geometry.k1}/(0.45+${m.geometry.k1}))(1+${m.geometry.k2}/(0.45+${m.geometry.k2}))}=${Number(rows[0][1]).toFixed(3)}\\,\\mathrm{m}`,
      );
      t(
        b,
        "L’élément ne participe pas au contreventement ; le bâtiment doit être contreventé par ailleurs. k₁ = k₂ = 0,10 représente l’hypothèse favorable de planchers très rigides, à confirmer par leurs raideurs réelles.",
      );
    }
    if (m.preliminary?.enabled) {
      const sigma = Math.min(r.materials.fyd, 400),
        area = Ac / 10000;
      const N0 =
        (m.loads.mode === "direct"
          ? m.loads.direct.NEd_kN
          : m.loads.actions.reduce(
              (sum, a) =>
                sum +
                (a.category === "G" ? 1.35 : 1.5) *
                  (Math.max(0, a.N_kN) +
                    a.axial.reduce((v, p) => v + Math.max(0, p.N_kN), 0)),
              0,
            )) + (m.loads.self_weight ? 1.35 * 25 * area * m.geometry.l_m : 0);
      const required = N0 / (1000 * (r.materials.fcd + 0.01 * sigma));
      b.push({
        kind: "calculation",
        preservePrecision: true,
        title: "Prédimensionnement de la section",
        reference:
          "Compression conventionnelle ; critère d’élancement EC2 5.8.3.1",
        explanation:
          "Un taux d’acier de départ de 1 % sert uniquement au coffrage. La première section arrondie à 5 cm satisfaisant compression et élancement est retenue ; le calcul d’aciers suit séparément.",
        formula:
          "A_{c,0}\\ge\\frac{N_{pre}}{1000(f_{cd}+0.01\\sigma_{s,0})},\\quad\\sigma_{s,0}=\\min(f_{yd};400)",
        substitution: `A_{c,0}\\ge\\frac{${Number(N0.toFixed(3))}}{1000(${m.materials.fck}/1.5+0.01\\times ${Number(sigma.toFixed(3))})}`,
        result: `A_{c,0}=${required.toFixed(4)}\\,\\mathrm{m^2},\\quad A_{c,retenu}=${area.toFixed(4)}\\,\\mathrm{m^2}`,
        conclusion:
          "La géométrie retenue figure ci-dessus. Le taux de 1 % ne représente pas le ferraillage nécessaire ni le ferraillage réellement choisi.",
      });
    }
    if (full) {
      formula(
        b,
        circle
          ? "i=D/4,\\quad\\lambda=l_0/i"
          : "i=\\sqrt{I_c/A_c}=h_p/\\sqrt{12},\\quad\\lambda=l_0/i",
      );
      formula(b, "\\lambda_{lim}=20ABC/\\sqrt n");
      t(
        b,
        "Les longueurs de flambement viennent des liaisons déclarées ou des longueurs efficaces saisies dans chacun des plans. Le test définitif d’élancement est refait avec les barres réelles, et non avec l’acier encore inconnu du premier passage.",
      );
    }
    if (!r.circular)
      table(
        b,
        ["Cas / plan", "λ", "λlim", "Dispense"],
        r.verification.buckling.map((v: any) => [
          `${v.case} / ${v.plane}`,
          v.lambda ?? v.lam,
          v.lambda_lim ?? v.lam_lim,
          v.ok ? "Oui" : "Non",
        ]),
      );
  }
  if (full) b.push({ kind: "svg", svg: structuralReportSketch(m, r) });
}

export function constructiveReportData(
  b: ReportBlock[],
  m: RCModel,
  r: RCResult,
  full: boolean,
) {
  h(b, "Dispositions à justifier avant exécution");
  if (m.kind === "rc-column") {
    const q = r.reinforcement,
      l = q.layout,
      tv = q.transverse,
      Ac =
        m.section.type === "circ"
          ? (Math.PI * m.section.a_cm ** 2) / 4
          : m.section.b_cm * m.section.h_cm;
    const lap = q.lap,
      ratio = m.detailing.rho1 / 100,
      lapArea = l.As_prov * (1 + ratio);
    if (full) {
      formula(
        b,
        "A_{s,max,courant}=0.04A_c,\\quad A_{s,max,recouvrement}=0.08A_c",
      );
      formula(
        b,
        "\\phi_{t,min}=\\max(6;\\phi_{l,max}/4),\\quad s_{cl,t,max}=\\min(20\\phi_{l,min};b;h;400)\\;[\\mathrm{mm}],\\quad s_{noeud}\\le0.6s_{cl,t,max}",
      );
    }
    table(
      b,
      ["Vérification", "Valeur", "Limite", "Statut"],
      [
        [
          "Aciers en zone courante (cm²)",
          l.As_prov,
          0.04 * Ac,
          l.As_prov <= 0.04 * Ac ? "Satisfait" : "Non satisfait",
        ],
        ...(lap
          ? [
              [
                "Aciers en zone de recouvrement (cm²)",
                lapArea,
                0.08 * Ac,
                lapArea <= 0.08 * Ac ? "Satisfait" : "Non satisfait",
              ],
            ]
          : []),
        [
          "Diamètre des cadres (mm)",
          tv.phi_t_mm,
          tv.phi_t_min_ec2_mm ?? Math.max(6, l.phi / 4),
          tv.phi_t_mm >= (tv.phi_t_min_ec2_mm ?? Math.max(6, l.phi / 4))
            ? "Satisfait"
            : "Non satisfait",
        ],
        [
          "Maintien transversal / distance 150 mm",
          (l.pins_b?.length ?? 0) + (l.pins_h?.length ?? 0)
            ? "Épingles complémentaires requises"
            : "Barres proches des angles tenus",
          "Détail de maintien à valider",
          "Non vérifié",
        ],
        [
          "Résistance au feu",
          m.documentation?.fireRating || "Non exigée",
          "EN 1992-1-2",
          m.documentation?.fireRating ? "Non vérifié" : "Non exigée",
        ],
      ],
    );
    t(
      b,
      "Le contrôle de distance signale les barres qui demandent des épingles ; la validation de tous les détails de maintien transversal n’est pas remplacée par le dessin d’un cadre extérieur. Les barres d’angle doivent être effectivement tenues.",
    );
    if (lap && full) {
      formula(
        b,
        "f_{bd}=2.25\\eta_1\\eta_2f_{ctd},\\quad l_{b,rqd}=\\frac{\\phi}{4}\\frac{\\sigma_{sd}}{f_{bd}},\\quad l_0=\\max(\\alpha_4\\alpha_6l_{b,rqd};15\\phi;0.20\\,\\mathrm{m})",
      );
      table(
        b,
        ["Recouvrement", "Valeur"],
        [
          ["Proportion de barres recouvertes (%)", m.detailing.rho1],
          ["Longueur l0 (cm)", lap.l0_cm],
        ],
      );
    }
  } else {
    if (full) {
      formula(
        b,
        "l_{b,rqd}=\\frac{\\phi}{4}\\frac{\\sigma_{sd}}{f_{bd}},\\quad l_{bd}=\\max(\\alpha_1\\alpha_2\\alpha_3\\alpha_4\\alpha_5l_{b,rqd};l_{b,min})",
      );
      table(
        b,
        [
          "Travée / nappe / groupe",
          "Barres",
          "Début / fin (m)",
          "Développé (m)",
        ],
        r.bars.flatMap((s: any, i: number) =>
          ["bottom", "top"].flatMap((key) =>
            s[key].groups.map((g: any) => [
              `${i + 1} / ${key === "bottom" ? "bas" : "haut"} / ${g.id}`,
              `${g.count} HA${g.phi_mm}`,
              `${reportNumber(g.start_m)} / ${reportNumber(g.end_m)}`,
              g.length_m,
            ]),
          ),
        ),
      );
    }
    table(
      b,
      [
        "Ancrage",
        "Forme",
        "lb,rqd / lbd (m)",
        "Disponible ou développé (m)",
        "Statut",
      ],
      r.bars.flatMap((s: any, i: number) =>
        ["bottom", "top"].flatMap((key) =>
          s[key].groups.flatMap((g: any) =>
            Object.entries(g.end_details ?? {}).map(
              ([side, e]: [string, any]) => [
                `${i + 1} / ${key === "bottom" ? "bas" : "haut"} / ${g.id} / ${side === "left" ? "gauche" : "droite"}`,
                e.shape === "bend90"
                  ? "Coude 90°"
                  : e.compression
                    ? "Droit comprimé"
                    : "Droit",
                `${reportNumber(e.lb_rqd_mm / 1000)} / ${reportNumber(e.lbd_mm / 1000)}`,
                e.shape === "bend90"
                  ? e.length_mm / 1000
                  : e.available_mm / 1000,
                e.fits ? "Satisfait" : "Non satisfait",
              ],
            ),
          ),
        ),
      ),
    );
    t(
      b,
      "Les crochets longitudinaux sont tracés selon les dimensions calculées, avec mandrin, courbure et retour. Le mode automatique préfère un coude vérifié lorsqu’il tient ; l’ancrage droit reste possible, et les barres comprimées restent droites. L’épure des arrêts inclut le décalage al et les longueurs d’ancrage. Les recouvrements de poutres ne sont pas calculés par ce module et demandent un détail d’exécution.",
    );
    table(
      b,
      ["Vérification", "Statut"],
      [
        ["Recouvrements des barres de poutre", "Non vérifié"],
        [
          "Résistance au feu",
          m.documentation?.fireRating ? "Non vérifié" : "Non exigée",
        ],
      ],
    );
  }
}
