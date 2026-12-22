import { reportNumber } from "../report-format";
import type { ReportBlock } from "../report";
import type { RCModel, RCBeamModel, RCColumnModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";

// Numerical substitutions use the solver trace at its available precision
// (course-reference records are already rounded by the supplied skill).
// This layer explains an existing result; it does not redimension the structure.
const n = (x: number) => {
  if (!Number.isFinite(x))
    throw Error("Trace de calcul incomplète ou non finie.");
  return reportNumber(x, true);
};
// Areas and concrete strength must not lose the small axial-force remainder.
const precise = (x: number) => {
  if (!Number.isFinite(x))
    throw Error("Trace de calcul incomplète ou non finie.");
  return String(Number(x.toPrecision(10)));
};
const plain = (x: number) => reportNumber(x);
const heading = (b: ReportBlock[], text: string) =>
  b.push({ kind: "heading", text });
const prose = (b: ReportBlock[], text: string) =>
  b.push({ kind: "text", text });
function calc(
  b: ReportBlock[],
  title: string,
  reference: string,
  explanation: string,
  formula: string,
  substitution: string,
  result: string,
  conclusion?: string,
) {
  let index = 1;
  for (let i = b.length - 1; i >= 0 && b[i].kind !== "heading"; i--)
    if (b[i].kind === "calculation") index++;
  b.push({
    kind: "calculation",
    preservePrecision: true,
    title: `${index}. ${title.replace(/^\d+[a-z]?\.\s*/, "")}`,
    reference,
    explanation,
    formula,
    substitution,
    result,
    conclusion,
  });
}

export function normativeBasis(b: ReportBlock[], column: boolean) {
  heading(b, "Référentiel et conventions de calcul");
  prose(
    b,
    "Référence de calcul : EN 1992-1-1, première génération, situation durable. Les résistances et dispositions sont établies suivant les hypothèses ci-dessous. L’annexe nationale applicable, les conditions d’exposition et les vérifications complémentaires doivent être confirmées pour le projet.",
  );
  b.push({
    kind: "table",
    headers: ["Étape", "Base retenue"],
    rows: [
      [
        "Résistances et diagrammes",
        "EC2 3.1.6, 3.1.7 et 3.2.7 ; γc = 1,50 ; γs = 1,15 ; αcc = 1 ; fck ≤ 50 MPa.",
      ],
      [
        "Flexion simple / composée",
        "Équilibre et compatibilité des déformations, EC2 6.1. Compression N > 0 ; moment ramené au centre du béton puis aux aciers.",
      ],
      [
        "Conventions de présentation",
        "Noms des pivots A/B/C et décomposition en sections fictives : outil de présentation. Aucune résistance BAEL à 0,85 fck, contrainte admissible BAEL ou coefficient de flambement BAEL n’est substitué aux paramètres EC2.",
      ],
      [
        "Section entièrement comprimée",
        "Diagramme parabole-rectangle EC2, εc2 = 2 ‰, εcu2 = 3,5 ‰ ; intégration des contraintes et acier élastoplastique. Les coefficients ψ et δG décrivent l’intégration du diagramme ; ils ne constituent pas une règle normative autonome.",
      ],
      [
        column ? "Stabilité" : "Effort tranchant",
        column
          ? "EC2 5.2 et 5.8 ; courbure ou rigidité nominale, acier réel, contrôle de convergence."
          : "EC2 6.2 et 9.2.2 ; treillis à angle variable ou θ = 45°, puis dispositions d’ancrage EC2 8.4.",
      ],
      [
        "Service",
        "EC2 7.2 (contraintes), 7.3 (fissuration), 7.4 (déformation). Un contrôle non exécuté reste identifié comme non vérifié.",
      ],
    ],
  });
  prose(
    b,
    "Les appellations des pivots décrivent les domaines de déformation. Les résistances restent celles de l’EC2 ; les approximations complémentaires sont identifiées avec leurs conditions d’emploi. Les formules ci-après détaillent les étapes de calcul et leurs limites.",
  );
}

export function materialDetails(b: ReportBlock[], m: RCModel, r: RCResult) {
  heading(b, "Résistances de calcul et diagrammes de matériaux");
  calc(
    b,
    "1. Béton et acier à l’ELU",
    "EC2 3.1.6 et 3.2.7 ; situation durable",
    "Les coefficients partiels sont appliqués aux résistances caractéristiques avant tout dimensionnement. Le profil de l’application fixe αcc à 1 et ne sélectionne pas automatiquement une annexe nationale.",
    "f_{cd}=\\alpha_{cc}f_{ck}/\\gamma_c,\\quad f_{yd}=f_{yk}/\\gamma_s",
    `f_{cd}=1\\times${n(m.materials.fck)}/1.5,\\quad f_{yd}=${n(m.materials.fyk)}/1.15`,
    `f_{cd}=${n(r.materials.fcd)}\\,\\mathrm{MPa},\\quad f_{yd}=${n(r.materials.fyd)}\\,\\mathrm{MPa}`,
  );
  const fctm = 0.3 * m.materials.fck ** (2 / 3);
  calc(
    b,
    "2. Traction du béton et seuil de plastification de l’acier",
    "EC2 tableau 3.1, 3.1.6 et 3.2.7, fck ≤ 50 MPa",
    "La résistance en traction intervient dans les minima, l’adhérence et les contrôles de fissuration. La déformation εyd fixe le début du palier d’acier.",
    "f_{ctm}=0.3f_{ck}^{2/3},\\quad f_{ctd}=0.7f_{ctm}/1.5,\\quad\\varepsilon_{yd}=f_{yd}/E_s",
    `f_{ctm}=0.3\\times${n(m.materials.fck)}^{2/3},\\quad\\varepsilon_{yd}=${n(r.materials.fyd)}/200000`,
    `f_{ctm}=${n(fctm)}\\,\\mathrm{MPa},\\quad f_{ctd}=${n((0.7 * fctm) / 1.5)}\\,\\mathrm{MPa},\\quad\\varepsilon_{yd}=${n(r.materials.fyd / 200000)}`,
  );
}

export function beamFlexureDetails(
  b: ReportBlock[],
  m: RCBeamModel,
  r: RCResult,
) {
  const mat = r.materials,
    bw = m.section.bw_cm / 100,
    h = m.section.h_cm / 100;
  for (const s of [...r.spans, ...r.supports]) {
    heading(
      b,
      `${s.label} — flexion ${s.negative ? "sur appui, nappe haute tendue" : "en travée, nappe basse tendue"}`,
    );
    if (Math.abs(s.MEd_kNm) < 1e-10) {
      prose(
        b,
        `Moment de calcul nul : pas de division par un moment de service nul et pas de calcul fictif de déformation d’acier. Aire requise retenue par le moteur : ${s.As1_req_mm2 / 100} cm². Le montage et les dispositions de continuité restent ceux du plan.`,
      );
      continue;
    }
    const d = s.d_mm / 1000,
      dp = s.dp_mm / 1000;
    calc(
      b,
      "1. Hauteur utile de calcul et position réelle",
      "EC2 6.1 et 8.2",
      "La position du centre de gravité des lits est contrôlée après le choix des barres. La hauteur de calcul peut rester plus faible que la hauteur réelle par prudence.",
      "d_{reel}=h-y_{s1},\\qquad d'_{reel}=y_{s2}",
      `d_{reel}=${n(h)}-${n(s.tension.centroid_mm / 1000)},\\quad d'_{reel}=${n(s.compression.centroid_mm / 1000)}`,
      `d_{reel}=${n(s.actual_d_mm / 1000)}\\,\\mathrm m,\\quad d'_{reel}=${n(s.actual_dp_mm / 1000)}\\,\\mathrm m`,
      `Hauteurs utilisées dans le calcul ELU : d = ${d} m et d’ = ${dp} m. La position réelle des aciers comprimés ne doit pas être confondue avec cette hypothèse de calcul ; si aucun acier comprimé de résistance n’est requis, cette nappe sert au montage et au contrôle ELS.`,
    );
    let width = bw;
    if (m.section.type === "t" && !s.negative) {
      const bf = m.section.beff_cm / 100,
        hf = m.section.hf_cm / 100;
      calc(
        b,
        "2. Position de la table comprimée",
        "EC2 6.1 ; décomposition de la section en T",
        "Le moment de référence de la table détermine si la section peut être traitée comme un rectangle de largeur efficace ou doit être décomposée en âme et débords.",
        "M_T=10^3b_{eff}h_ff_{cd}(d-h_f/2)",
        `M_T=10^3\\times${n(bf)}\\times${n(hf)}\\times${n(mat.fcd)}\\times(${n(d)}-${n(hf)}/2)`,
        `M_T=${n(s.MT_kNm)}\\,\\mathrm{kN\\,m}`,
        s.MEd_kNm <= s.MT_kNm
          ? "La compression est reprise dans la table : rectangle équivalent de largeur beff."
          : "La compression dépasse la table : le moment des débords est retiré avant de dimensionner l’âme.",
      );
      width = s.MEd_kNm <= s.MT_kNm ? bf : bw;
    } else if (m.section.type === "t")
      prose(
        b,
        "Moment négatif : la table supérieure est tendue et n’est pas créditée dans la résistance ELU. Le calcul utilise l’âme bw.",
      );
    const webM = Math.max(0, s.MEd_kNm - s.flange_M_kNm);
    calc(
      b,
      "3. Moment réduit et moment limite",
      "EC2 6.1 · équilibre en flexion simple",
      "Le moment réduit est comparé à la limite de la branche retenue. La présence d’acier comprimé résulte de cette comparaison et ne peut pas être remplacée par du simple montage.",
      "\\mu=\\frac{10^{-3}M_{Ed,ame}}{b d^2f_{cd}},\\qquad\\mu\\mathrel{\\lessgtr}\\mu_{lim}",
      `\\mu=\\frac{10^{-3}\\times${n(webM)}}{${n(width)}\\times${n(d)}^2\\times${n(mat.fcd)}}`,
      `\\mu=${n(s.mu)},\\qquad\\mu_{lim}=${n(s.mu_limit)}`,
      s.mu <= s.mu_limit
        ? "La limite n’est pas dépassée : aucun acier comprimé de résistance n’est nécessaire."
        : "La limite est dépassée : les deux nappes participent à la résistance.",
    );
    if (!mat.limited) {
      const epsyd = mat.fyd / 200000,
        al = 0.0035 / (0.0035 + epsyd);
      calc(
        b,
        "4. Origine de la limite du moment réduit",
        "EC2 3.1.7, 3.2.7 ; bloc λ = 0,8",
        "Sans limitation du béton à l’ELS dans ce profil, la limite est issue de la déformation de plastification de l’acier.",
        "\\alpha_l=\\frac{\\varepsilon_{cu}}{\\varepsilon_{cu}+\\varepsilon_{yd}},\\quad\\mu_{lim}=0.8\\alpha_l(1-0.4\\alpha_l)",
        `\\varepsilon_{yd}=${n(mat.fyd)}/200000,\\quad\\alpha_l=0.0035/(0.0035+${n(epsyd)})`,
        `\\alpha_l=${n(al)},\\quad\\mu_{lim}=${n(s.mu_limit)}`,
      );
    } else {
      const gamma = s.Mser_kNm > 1e-10 ? s.MEd_kNm / s.Mser_kNm : 1.5,
        ae = mat.ae,
        fck = mat.fck;
      const inclined = mat.diagram === "inclined";
      const K = inclined
        ? (75.3 * fck -
            189.8 +
            (-5.6 * fck + 874.5) * ae +
            (0.04 * fck - 13) * ae * ae) *
          1e-4
        : (71.2 * fck +
            108 +
            (-5.2 * fck + 847.4) * ae +
            (0.03 * fck - 12.5) * ae * ae) *
          1e-4;
      calc(
        b,
        "4. Limite couplée à l’ELS",
        "Relation approchée de dimensionnement ; ne constitue pas une formule normative EC2",
        "Les classes XD/XF/XS utilisent la relation approchée du moment limite avec αe et le rapport des moments. Le contrôle final des contraintes reste réalisé avec l’acier réel.",
        inclined
          ? "\\mu_{lim}=\\frac{f_{ck}K}{(4.62-1.66\\gamma)f_{ck}+165.69-79.62\\gamma}"
          : "\\mu_{lim}=\\frac{f_{ck}K}{(4.69-1.70\\gamma)f_{ck}+159.90-76.20\\gamma}",
        `\\gamma=${n(s.MEd_kNm)}/${n(s.Mser_kNm)},\\quad\\alpha_e=${n(ae)},\\quad K=${n(K)}`,
        `\\mu_{lim}=${n(s.mu_limit)}`,
      );
    }
    const useMu = Math.min(s.mu, s.mu_limit);
    calc(
      b,
      "5. Axe neutre, pivot et bras de levier",
      "EC2 6.1 ; approximation du bras de levier z pour μ ≤ 0,225",
      "L’axe neutre et le bras de levier sont issus du moment repris par le béton. Le moteur utilise son approximation du bras de levier aux faibles moments ; elle est indiquée explicitement.",
      `\\alpha=\\frac{1-\\sqrt{1-2\\mu_*}}{0.8},\\quad z=${useMu <= 0.225 ? "d(1-0.6\\mu_*)" : "d(1-0.4\\alpha)"}`,
      `\\alpha=\\frac{1-\\sqrt{1-2\\times${n(useMu)}}}{0.8},\\quad d=${n(d)}\\,\\mathrm m`,
      `\\alpha=${n(s.alpha)},\\quad z=${n(s.z_mm / 1000)}\\,\\mathrm m`,
      `Pivot ${s.pivot}. La contrainte de l’acier tendu est calculée selon le diagramme ${mat.diagram === "inclined" ? "à palier incliné" : "élastoplastique à palier horizontal"} choisi.`,
    );
    calc(
      b,
      "6. Déformation et contrainte de l’acier",
      "EC2 3.2.7 et 6.1",
      "La contrainte n’est pas supposée systématiquement égale à fyd : elle est évaluée avec la déformation et le diagramme d’acier utilisés dans le calcul.",
      "\\varepsilon_s=\\varepsilon_{cu}\\frac{1-\\alpha}{\\alpha},\\quad\\sigma_s=\\sigma_s(\\varepsilon_s)",
      `\\alpha=${n(s.alpha)},\\quad\\varepsilon_{cu}=0.0035,\\quad f_{yd}=${n(mat.fyd)}\\,\\mathrm{MPa}`,
      `\\varepsilon_s=${n(s.epsilon_s)},\\quad\\sigma_s=${n(s.sigma_s_MPa)}\\,\\mathrm{MPa}`,
      s.pivot === "A"
        ? "Au pivot A avec palier incliné, εs est plafonnée à εud selon la classe de ductilité."
        : undefined,
    );
    if (s.As2_calc_mm2 > 1e-10) {
      const Ml = s.mu_limit * width * d * d * mat.fcd * 1000;
      calc(
        b,
        "7. Aciers comprimés de résistance",
        "EC2 6.1 ; équilibre du moment complémentaire",
        "Le moment excédentaire est repris par le couple d’aciers séparés par d − d’. Le montage ne remplace pas cette section.",
        "A_{s2}=10\\frac{M_{Ed,ame}-M_{lim}}{(d-d')\\sigma_{s2}}",
        `A_{s2}=10\\frac{${n(webM)}-${n(Ml)}}{(${n(d)}-${n(dp)})\\times${n(s.sigma_s2_MPa)}}`,
        `A_{s2}=${n(s.As2_calc_mm2 / 100)}\\,\\mathrm{cm^2}`,
      );
    }
    const Ml = Math.min(webM, s.mu_limit * width * d * d * mat.fcd * 1000);
    calc(
      b,
      "8. Aciers tendus calculés",
      "EC2 6.1 ; équilibre de la résultante de traction",
      "L’aire calculée additionne le terme du béton, le terme des aciers comprimés et, pour un T réel, celui des débords de table. Elle est ensuite comparée au minimum constructif.",
      "A_{s1}=10\\frac{M_*}{z\\sigma_{s1}}+A_{s2}\\frac{\\sigma_{s2}}{\\sigma_{s1}}+A_{s,table}",
      `A_{s1}=10\\frac{${n(Ml)}}{${n(s.z_mm / 1000)}\\times${n(s.sigma_s_MPa)}}+${n(s.As2_calc_mm2 / 100)}\\frac{${n(s.sigma_s2_MPa)}}{${n(s.sigma_s_MPa)}}${s.flange_M_kNm ? `+${n(s.As1_calc_mm2 / 100 - (10 * Ml) / ((s.z_mm / 1000) * s.sigma_s_MPa) - ((s.As2_calc_mm2 / 100) * s.sigma_s2_MPa) / s.sigma_s_MPa)}` : ""}`,
      `A_{s1,calc}=${n(s.As1_calc_mm2 / 100)}\\,\\mathrm{cm^2}`,
    );
    calc(
      b,
      "9. Minimum et aire requise",
      "EC2 9.2.1.1 (9.1N) ; fct,eff du profil sélectionné",
      "L’aire requise est le maximum du calcul de résistance et du minimum. Le ferraillage réel est vérifié séparément après arrondi et placement des barres.",
      "A_{s,min}=10^4\\max(0.26f_{ct,eff}b_wd/f_{yk};0.0013b_wd)",
      `A_{s,min}=10^4\\max(0.26\\times${n(mat.crack_control ? mat.fctm : Math.max(1, 1.6 - h) * mat.fctm)}/${n(mat.fyk)}\\times${n(bw)}\\times${n(d)};0.0013\\times${n(bw)}\\times${n(d)})`,
      `A_{s,min}=${n(s.As_min_mm2 / 100)}\\,\\mathrm{cm^2},\\quad A_{s,req}=${n(s.As1_req_mm2 / 100)}\\,\\mathrm{cm^2}`,
    );
    if (s.iterations.length > 1)
      b.push({
        kind: "table",
        headers: ["Itération", "d calcul (m)", "d réel (m)", "As1 / As2 (cm²)"],
        rows: s.iterations.map((it: any) => [
          String(it.iteration),
          n(it.d_mm / 1000),
          n(it.real_d_mm / 1000),
          `${n(it.As1_mm2 / 100)} / ${n(it.As2_mm2 / 100)}`,
        ]),
      });
  }
}

export function columnStabilityDetails(
  b: ReportBlock[],
  m: RCColumnModel,
  r: RCResult,
) {
  if (r.circular) return;
  const Ac = r.section.Ac_cm2 / 10000,
    mat = r.materials;
  heading(
    b,
    "Imperfections, première décision et contrôle après choix des barres",
  );
  const imp = r.imperfections;
  prose(
    b,
    "Les moments du premier ordre, l’imperfection géométrique et l’excentricité minimale sont distingués. Le premier test utilise B = 1,1 si l’acier est inconnu ; le test définitif utilise l’aire réelle. Une dispense initiale peut donc être retirée.",
  );
  b.push({
    kind: "table",
    headers: ["Paramètre d’imperfection", "Valeur"],
    rows: Object.entries(imp)
      .filter(([, v]) => typeof v === "number")
      .map(([k, v]) => [
        (
          {
            theta0: "\\theta_0",
            alpha_h: "\\alpha_h",
            alpha_m: "\\alpha_m",
            theta_i: "\\theta_i",
            ei_min_m: "e_{i,min} (m)",
            ei_y_m: "e_{i,y} (m)",
            ei_z_m: "e_{i,z} (m)",
            h_total_m: "Hauteur totale (m)",
            m_elements: "Nombre d’éléments",
          } as Record<string, string>
        )[k] ?? k,
        plain(v as number),
      ]),
  });
  for (const [i, c] of r.cases.entries()) {
    heading(b, `${c.combo} — plan ${c.plane}`);
    const dim = r.geometry[`plane_${c.plane}`].dim_cm / 100,
      bk = r.verification.buckling[i];
    calc(
      b,
      "1. Rayon de giration et élancement",
      "EC2 5.8.3.2",
      "La dimension du plan considéré définit le rayon de giration ; les longueurs efficaces dépendent des liaisons retenues.",
      "i=h_p/\\sqrt{12},\\qquad\\lambda=l_0/i",
      `i=${n(dim)}/\\sqrt{12},\\qquad\\lambda=${n(c.l0)}/(${n(dim)}/\\sqrt{12})`,
      `\\lambda=${n(c.lam)}`,
    );
    calc(
      b,
      "2. Excentricité minimale et moment du premier ordre",
      "EC2 5.2 et 6.1(4)",
      "L’imperfection est ajoutée au moment équivalent ; le moment minimal NEd·e0,min est une borne de section et ne doit pas être additionné une seconde fois.",
      "e_{0,min}=\\max(0.020;h_p/30),\\quad M_{0Ed}=M_{0e}+N_{Ed}e_i",
      `e_{0,min}=\\max(0.020;${n(dim)}/30),\\quad M_{0Ed}=${n(c.M0)}+${n(c.N)}\\times${n(c.ei)}`,
      `e_{0,min}=${n(c.e0min)}\\,\\mathrm m,\\quad M_{0Ed}=${n(c.M0 + c.N * c.ei)}\\,\\mathrm{kN\\,m}`,
      c.basis,
    );
    calc(
      b,
      "Imperfection géométrique du modèle",
      "EC2 5.2 ; convention conservative d’excentricité",
      "L’inclinaison générale suit l’EC2 avec la racine carrée dans αm. Le calcul retient en plus un plancher prudent de 0,020 m pour ei ; ce plancher d’imperfection est une convention du modèle, distincte du minimum de section e0,min.",
      "\\theta_i=\\frac1{200}\\alpha_h\\alpha_m,\\quad\\alpha_m=\\sqrt{0.5(1+1/m)},\\quad e_i=\\max(\\theta_i l_0/2;0.020)",
      `\\theta_i=\\frac1{200}\\times${n(imp.alpha_h)}\\times${n(imp.alpha_m)},\\quad e_i=\\max(${n(imp.theta_i)}\\times${n(c.l0)}/2;0.020)`,
      `e_i=${n(c.ei)}\\,\\mathrm m`,
    );
    if (c.phi_ef != null && Number.isFinite(c.M0Eqp))
      calc(
        b,
        "Fluage effectif",
        "EC2 5.8.4 ; moments de la combinaison quasi permanente du modèle",
        "Le coefficient final de fluage est pondéré par le rapport du moment quasi permanent au moment du premier ordre ELU. La convention d’imperfection du modèle est conservée dans ces deux moments.",
        "\\varphi_{ef}=\\varphi(\\infty,t_0)\\frac{M_{0Eqp}}{M_{0Ed}}",
        `\\varphi_{ef}=${n(m.materials.phi_inf_t0)}\\times\\frac{${n(c.M0Eqp)}}{${n(c.M0 + c.N * c.ei)}}`,
        `\\varphi_{ef}=${n(c.phi_ef)}`,
      );
    else if (c.phi_ef != null)
      prose(
        b,
        `Combinaison quasi permanente non fournie : le moteur conserve φef = φ(∞,t0) = ${c.phi_ef} sans réduction. Le coefficient définitif de stabilité vaut A = ${bk.A}. Aucun rapport de moments quasi permanent n’est inventé.`,
      );
    else
      prose(
        b,
        "Moment quasi permanent non fourni : A = 0,7 pour le test d’élancement ; φef = 2 par hypothèse dans le calcul de second ordre. Ces deux valeurs par défaut sont distinctes et doivent être confirmées.",
      );
    calc(
      b,
      "3. Élancement limite avec les barres réelles",
      "EC2 5.8.3.1 (5.13N)",
      "Le fluage effectif, l’effort réduit, le diagramme des moments et l’acier réellement retenu déterminent les coefficients A, B et C.",
      "n=\\frac{10^{-3}N_{Ed}}{A_cf_{cd}},\\quad\\omega=\\frac{10^{-4}A_{s,reel}f_{yd}}{A_cf_{cd}},\\quad\\lambda_{lim}=\\frac{20ABC}{\\sqrt n}",
      `n=${n(bk.n)},\\quad\\omega=${n(bk.omega)},\\quad\\lambda_{lim}=\\frac{20\\times${n(bk.A)}\\times${n(bk.B)}\\times${n(bk.C)}}{\\sqrt{${n(bk.n)}}}`,
      `\\lambda=${n(c.lam)}${bk.ok ? "\\le " : ">"}\\lambda_{lim}=${n(bk.lam_lim)}`,
      bk.ok
        ? "Le test définitif permet de négliger le second ordre pour ce cas ; un second ordre déjà engagé reste conservé dans la cascade."
        : "Le second ordre doit être pris en compte pour ce cas.",
    );
    prose(
      b,
      `A = 1/(1 + 0,2 φef), B = √(1 + 2ω), C = 1,7 − rm. φef ${c.phi_ef == null ? "inconnu : hypothèse signalée par le moteur" : `= ${c.phi_ef}`} ; rm = ${c.rm}. Ac = ${Ac} m².`,
    );
    const s = r.verification.sections[i].sections.find(
        (s: any) => s.second_order,
      ),
      so = s?.second_order;
    if (!so) continue;
    if (!so.stable) {
      prose(
        b,
        "Second ordre hors domaine stable : la valeur de pénalisation retournée par le moteur n’est pas un moment physique validé. Modifier la section ou le modèle ; aucune application numérique d’amplification stable n’est présentée pour ce cas.",
      );
      continue;
    }
    if (so.method === "courbure") {
      calc(
        b,
        "4. Courbure nominale",
        "EC2 5.8.8",
        "La courbure tient compte de l’effort normal et du fluage. Les coefficients sont réévalués avec l’acier réel.",
        "\\frac1r=K_rK_\\varphi\\frac{\\varepsilon_{yd}}{0.45d},\\quad K_r=\\min\\left(\\frac{n_u-n}{n_u-n_{bal}};1\\right),\\quad K_\\varphi=\\max(1+\\beta\\varphi_{ef};1)",
        `K_r=${n(so.Kr)},\\quad K_\\varphi=${n(so.Kphi)},\\quad\\frac1r=${n(so.Kr)}\\times${n(so.Kphi)}\\times${n(so.inv_r0)}`,
        `1/r=${n(so.inv_r)}\\,\\mathrm{m^{-1}}`,
      );
      calc(
        b,
        "5. Excentricité et moment du second ordre",
        "EC2 5.8.8 (5.33–5.35)",
        "Le moment du second ordre est ajouté au moment du premier ordre, imperfections déjà incluses.",
        "e_2=\\frac{l_0^2}{c}\\frac1r,\\quad M_2=N_{Ed}e_2,\\quad M_{Ed}=M_{0Ed}+M_2",
        `e_2=\\frac{${n(c.l0)}^2}{${n(so.c)}}\\times${n(so.inv_r)},\\quad M_2=${n(c.N)}\\times${n(so.e2_m)}`,
        `e_2=${n(so.e2_m)}\\,\\mathrm m,\\quad M_{Ed}=${n(so.M0Ed_kNm)}+${n(so.M2_kNm)}=${n(so.MEd_kNm)}\\,\\mathrm{kN\\,m}`,
      );
    } else {
      calc(
        b,
        "4a. Coefficients de rigidité",
        "EC2 5.8.7.2",
        "Le choix de branche dépend du taux réel d’armature à chaque itération. Les unités MPa et m donnent EI en MN·m².",
        "E_{cd}=E_{cm}/1.2,\\quad EI=K_cE_{cd}I_c+K_sE_sI_s",
        `EI=${n(so.Kc)}\\times${n(so.Ecd_MPa)}\\times${n(so.Ic_m4)}+${n(so.Ks)}\\times200000\\times${n(so.Is_m4)}`,
        `EI=${n(so.EI_MNm2)}\\,\\mathrm{MN\\,m^2}`,
        `Branche ${so.branch} ; Kc = ${so.Kc} ; Ks = ${so.Ks}.`,
      );
      calc(
        b,
        "4. Rigidité nominale et charge critique",
        "EC2 5.8.7",
        "La rigidité utilisée est nominale et inclut le fluage et l’armature. Elle ne correspond pas à la rigidité brute du béton seul.",
        "EI=K_cE_{cd}I_c+K_sE_sI_s,\\quad N_B=\\pi^2EI/l_0^2",
        `EI=${n(so.EI_MNm2)}\\,\\mathrm{MN\\,m^2},\\quad N_B=\\pi^2\\times${n(so.EI_MNm2)}/${n(c.l0)}^2`,
        `N_B=${n(so.NB_MN)}\\,\\mathrm{MN}`,
        so.stable
          ? "NB > NEd : le domaine stable de la méthode est respecté."
          : "NB ≤ NEd : aucune validation de stabilité n’est possible avec cette rigidité.",
      );
      calc(
        b,
        "5. Amplification du moment",
        "EC2 5.8.7.3",
        "L’amplification dépend de la charge critique et du diagramme du premier ordre. Les contrôles de convergence du moteur restent déterminants.",
        "M_{Ed}=M_{0Ed}\\left(1+\\frac{\\pi^2/c_0}{N_B/N_{Ed}-1}\\right)",
        `M_{Ed}=${n(so.M0Ed_kNm)}\\left(1+\\frac{\\pi^2/${n(m.options.c0)}}{${n(so.NB_MN)}/(${n(c.N)}10^{-3})-1}\\right)`,
        `M_{Ed}=${n(so.MEd_kNm)}\\,\\mathrm{kN\\,m}`,
      );
    }
  }
  const iterations = r.cascade
    .filter((s: any) => s.stage === 3)
    .flatMap((s: any) => s.iterations ?? []);
  if (iterations.length) {
    heading(b, "Journal de convergence acier / second ordre");
    b.push({
      kind: "table",
      headers: ["Itération", "Acier retenu (cm²)", "État"],
      rows: iterations.map((it: any, i: number) => [
        String(it.iteration ?? i + 1),
        String(
          it.layout?.As_prov ?? it.As_tot ?? "voir contrôles de la cascade",
        ),
        it.all_ok === false
          ? "À poursuivre"
          : "Réévaluation des sections et de l’élancement",
      ]),
    });
  }
}

export function columnFlexureDetails(
  b: ReportBlock[],
  m: RCColumnModel,
  r: RCResult,
) {
  const mat = r.materials,
    Ac =
      (m.section.type === "circ"
        ? (Math.PI * m.section.a_cm ** 2) / 4
        : m.section.b_cm * m.section.h_cm) / 10000;
  heading(
    b,
    "Compression centrée : étape de la cascade, et non dispense automatique",
  );
  const N = Math.max(...r.combinations.map((c: any) => c.N_base_kN));
  const Fc = 1000 * Ac * mat.fcd,
    sigma = Math.min(400, mat.fyd),
    AsCalc = (10 * Math.max(0, N - Fc)) / sigma,
    AsMinN = N / mat.fyd,
    AsMinConcrete = 20 * Ac,
    AsMin = Math.max(AsMinN, AsMinConcrete),
    AsCompression = Math.max(AsCalc, AsMin);
  calc(
    b,
    "Résistance du béton et contrainte des aciers en compression simple",
    "EC2 3.1.7, 3.2.7 et 6.1 ; déformation uniforme",
    "L’effort normal de calcul est comparé à la résultante du béton. Sous la déformation uniforme de 2 ‰, la contrainte de l’acier vaut au plus 400 MPa : elle n’est pas automatiquement égale à fyd. Cette étape n’est retenue que si la cascade autorise la compression simple ; sinon elle reste informative.",
    "F_c=10^3A_cf_{cd},\\quad\\sigma_s=\\min(E_s\\varepsilon_{c2};f_{yd})",
    `F_c=10^3\\times${precise(Ac)}\\times${precise(mat.fcd)},\\quad\\sigma_s=\\min(200000\\times0.002;${n(mat.fyd)})`,
    `F_c=${n(Fc)}\\,\\mathrm{kN},\\quad\\sigma_s=${n(sigma)}\\,\\mathrm{MPa}`,
    `Niveau final de la cascade : ${r.circular ? "compression centrée, section circulaire" : r.final_stage}. Le ferraillage final reste celui indiqué dans la synthèse.`,
  );
  calc(
    b,
    "Effort restant à reprendre et section d’acier calculée",
    "EC2 6.1 ; équilibre sous compression centrée",
    "Le terme négatif éventuel NEd − Fc est ramené à zéro : le béton suffisant en résistance ne dispense jamais du minimum d’armatures. Le facteur 10 convertit kN et MPa en cm².",
    "F_s=\\max(N_{Ed}-F_c;0),\\qquad A_{s,calc}=10F_s/\\sigma_s",
    `F_s=\\max(${n(N)}-${n(Fc)};0),\\quad A_{s,calc}=10\\times${n(Math.max(0, N - Fc))}/${n(sigma)}`,
    `F_s=${n(Math.max(0, N - Fc))}\\,\\mathrm{kN},\\quad A_{s,calc}=${n(AsCalc)}\\,\\mathrm{cm^2}`,
  );
  calc(
    b,
    "Minimum réglementaire et besoin retenu en compression simple",
    "EC2 9.5.2 (9.12N)",
    "Les deux termes du minimum sont calculés séparément, puis comparés au besoin de résistance. Ac est exprimée en m² et les sections d’acier en cm². La limite courante de 4 % du béton reste distincte du maximum en recouvrement.",
    "A_{s,min}=\\max\\left(\\frac{N_{Ed}}{f_{yd}};20A_c\\right),\\quad A_{s,req,comp}=\\max(A_{s,calc};A_{s,min})",
    `A_{s,min}=\\max\\left(${n(N)}/${n(mat.fyd)};20\\times${precise(Ac)}\\right)=\\max(${n(AsMinN)};${n(AsMinConcrete)})`,
    `A_{s,min}=${n(AsMin)}\\,\\mathrm{cm^2},\\quad A_{s,req,comp}=${n(AsCompression)}\\,\\mathrm{cm^2}`,
    "Ce besoin de compression simple ne remplace pas le dimensionnement sous N et M lorsque la cascade passe en flexion composée.",
  );
  columnInteractionDetails(b, r, Ac);
  if (r.circular || !r.fc_reference?.elu) return;
  const ref = r.fc_reference,
    e = ref.elu,
    dim = r.geometry[`plane_${ref.plane}`].dim_cm / 100,
    d = dim - r.section.d_prime_cm / 100;
  heading(
    b,
    `Flexion composée — équilibre de contrôle : ${ref.case}, plan ${ref.plane}, ${ref.section}`,
  );
  prose(
    b,
    "Ce calcul de contrôle détaille le domaine de déformation et l’équilibre de la section. Le ferraillage définitif est choisi par le moteur d’interaction symétrique sur toutes les combinaisons et les deux plans, puis vérifié avec les barres réellement retenues. Les aires de cette référence ne remplacent pas l’enveloppe finale.",
  );
  calc(
    b,
    "1. Transport du moment aux aciers",
    "Équilibre statique ; convention compression positive",
    "Le transport du moment est une identité d’équilibre commune aux présentations BAEL et EC2. Les résistances utilisées dans la suite sont celles de l’EC2.",
    "M_{Ed,A}=M_{Ed,G}+N_{Ed}(d-h/2),\\quad e_0=M_{Ed,G}/N_{Ed}",
    `M_{Ed,A}=${n(ref.M_kNm)}+${n(ref.N_kN)}(${n(d)}-${n(dim)}/2)`,
    `M_{Ed,A}=${n(e.MEdA_kNm)}\\,\\mathrm{kN\\,m}`,
    `Classement ${ref.classification.case} : ${ref.classification.reason}.`,
  );
  if (ref.classification.case === "A") {
    calc(
      b,
      "2a. Réduction à la flexion simple fictive",
      "EC2 6.1 ; équilibre de la section autour des aciers As1",
      "La section est dimensionnée sous le moment transporté, puis la résultante normale est retranchée de l’aire fictive. La résistance du béton et les déformations restent celles de l’EC2.",
      "\\mu=\\frac{10^{-3}M_{Ed,A}}{b d^2f_{cd}},\\quad\\mu\\mathrel{\\lessgtr}\\mu_{lim}",
      `M_{Ed,A}=${n(e.MEdA_kNm)}\\,\\mathrm{kN\\,m},\\quad d=${n(d)}\\,\\mathrm m`,
      `\\mu=${n(e.mu_cu)},\\quad\\mu_{lim}=${n(e.mu_lu)}`,
      e.As2_needed
        ? "La section fictive demande également des aciers comprimés."
        : "La section fictive est dimensionnée sans aciers comprimés de résistance.",
    );
    calc(
      b,
      "2b. Axe neutre, levier et acier fictif",
      "EC2 6.1 ; branche effectivement retenue",
      "Le bras de levier et la contrainte d’acier proviennent du calcul fictif en flexion simple. Les minima et la symétrie finale sont contrôlés après la correction par N/σs.",
      "\\mathcal A_{s1}=10M_*/(z\\sigma_{s1})+A_{s2}\\sigma_{s2}/\\sigma_{s1}",
      `z=${n(e.z_c)}\\,\\mathrm m,\\quad\\alpha_u=${n(e.alpha_u)},\\quad\\sigma_{s1}=${n(e.sigma_s1 ?? e.sigma_s1_e)}\\,\\mathrm{MPa}`,
      `\\mathcal A_{s1}=${n(e.A_s1_flexion_simple_cm2)}\\,\\mathrm{cm^2},\\quad A_{s2}=${n(e.As2_cm2)}\\,\\mathrm{cm^2}`,
    );
    calc(
      b,
      "2. Section partiellement tendue",
      "EC2 6.1 ; réduction en flexion simple autour de As1",
      "L’acier fictif de flexion simple est diminué du terme de compression N/σs. Le signe de N est conservé : une traction augmenterait l’aire au lieu de la diminuer.",
      "A_{s1}=\\mathcal A_{s1}-10N_{Ed}/\\sigma_{s1}",
      `A_{s1}=${n(e.A_s1_flexion_simple_cm2)}-${n(e.N_over_sigma_cm2)}`,
      `A_{s1,calc}=${n(e.As1_calc_cm2)}\\,\\mathrm{cm^2},\\quad A_{s2}=${n(e.As2_cm2)}\\,\\mathrm{cm^2}`,
    );
  } else if (ref.classification.case === "B") {
    calc(
      b,
      "2. Section entièrement tendue",
      "EC2 6.1 ; équilibre des deux nappes",
      "Le béton tendu est négligé ; les deux nappes équilibrent l’effort normal de traction et son excentricité.",
      "A_{s1}=10\\frac{|N|e_{A2}}{z_Af_{yd}},\\quad A_{s2}=10\\frac{|N|e_{A1}}{z_Af_{yd}}",
      `N=${n(ref.N_kN)}\\,\\mathrm{kN},\\quad e_{A1}=${n(e.eA1)},\\quad e_{A2}=${n(e.eA2)},\\quad z_A=${n(e.zA)}\\,\\mathrm m`,
      `A_{s1}=${n(e.As1_cm2)}\\,\\mathrm{cm^2},\\quad A_{s2}=${n(e.As2_cm2)}\\,\\mathrm{cm^2}`,
    );
  } else if (e.state) {
    const s = e.state;
    prose(
      b,
      "Compression avec moment dans l’équilibre de contrôle : le champ des déformations et les contraintes signées déterminent si chaque nappe est tendue ou comprimée. Le diagramme parabole-rectangle est intégré avec fcd EC2. La section est résolue par équilibre de N et du moment ; aucun coefficient BAEL de résistance n’est ajouté.",
    );
    calc(
      b,
      "2. Résultante du béton comprimé",
      "EC2 3.1.7 et 6.1 ; intégration analytique du diagramme",
      "ψ décrit le remplissage du diagramme et δG la profondeur de sa résultante. Ces coefficients ne sont pas des coefficients partiels de sécurité.",
      "F_c=10^3\\psi b h f_{cd},\\quad y_c=\\delta_G h,\\quad\\xi_h=x/h",
      `\\psi=${n(s.psi)},\\quad\\delta_G=${n(s.delta_G)},\\quad x=${n(s.x_m)}\\,\\mathrm m`,
      `F_c=${n(s.Fc_kN)}\\,\\mathrm{kN},\\quad\\xi_h=${n(s.xi_h)}`,
      s.region,
    );
    if (s.xi_h > 1)
      calc(
        b,
        "3. Développement du pivot C",
        "Relations d’intégration des contraintes, contrôlées contre le diagramme EC2",
        "Le coefficient de déformation λd est distinct du coefficient de bloc λ = 0,8 de la flexion simple et de l’élancement λ du poteau.",
        "\\lambda_d=\\frac4{7\\xi_h-3},\\quad\\psi=1-\\frac4{21}\\lambda_d^2,\\quad\\delta_G=\\frac{1/2-8\\lambda_d^2/49}{\\psi}",
        `\\lambda_d=\\frac4{7\\times${n(s.xi_h)}-3},\\quad\\psi=1-\\frac4{21}\\times${n(s.lambda_def)}^2`,
        `\\lambda_d=${n(s.lambda_def)},\\quad\\psi=${n(s.psi)},\\quad\\delta_G=${n(s.delta_G)}`,
      );
    calc(
      b,
      "4. Équilibre des deux nappes longitudinales",
      "EC2 6.1 ; armatures symétriques χ = 1 dans ce projet",
      "La contrainte de chaque nappe est issue de sa déformation. Le mot « tendue » n’est pas appliqué à une nappe qui reste comprimée au pivot C.",
      "N_{Ed}=F_c+0.1A_{sc}\\sigma_{sc}+0.1A_s\\sigma_s",
      `N_{Ed}=${n(s.Fc_kN)}+0.1\\times${n(e.Asc_cm2)}\\times${n(s.sigma_sc_MPa)}+0.1\\times${n(e.As_cm2)}\\times${n(s.sigma_s_MPa)}`,
      `A_{sc}=${n(e.Asc_cm2)}\\,\\mathrm{cm^2},\\quad A_s=${n(e.As_cm2)}\\,\\mathrm{cm^2}`,
    );
    if (e.Asc_cm2 > 1e-9) {
      const chi = e.As_cm2 / e.Asc_cm2,
        denominator = s.sigma_sc_MPa + chi * s.sigma_s_MPa;
      if (Math.abs(denominator) > 1e-8)
        calc(
          b,
          "Section d’acier issue de l’équilibre normal",
          "EC2 6.1 ; équilibre de contrôle, contraintes signées",
          "Le rapport χ = As/Asc fixe le partage entre les nappes. Une fois l’axe neutre résolu avec les deux équilibres, l’effort restant après la contribution du béton donne l’aire de la nappe Asc. Cet équilibre de contrôle reste distinct du ferraillage symétrique enveloppé dans tous les plans.",
          "A_{sc}=10\\frac{N_{Ed}-F_c}{\\sigma_{sc}+\\chi\\sigma_s},\\quad A_s=\\chi A_{sc}",
          `A_{sc}=10\\frac{${n(ref.N_kN)}-${n(s.Fc_kN)}}{${n(s.sigma_sc_MPa)}+${n(chi)}\\times(${n(s.sigma_s_MPa)})}`,
          `A_{sc}=${n(e.Asc_cm2)}\\,\\mathrm{cm^2},\\quad A_s=${n(e.As_cm2)}\\,\\mathrm{cm^2}`,
        );
    }
  }
  heading(b, "Justification finale avec le ferraillage retenu");
  for (const v of r.verification.sections) {
    const s = v.sections.reduce((a: any, z: any) => (z.M > a.M ? z : a));
    if (s.MRd == null) {
      prose(
        b,
        `${v.combo}, plan ${v.plane} : résistance introuvable, section non justifiée.`,
      );
      continue;
    }
    calc(
      b,
      `${v.combo} — plan ${v.plane}`,
      "EC2 6.1 ; moteur d’interaction et acier réel",
      "La résistance est recalculée sous le même effort normal que le moment de calcul. Les barres intermédiaires non situées sur les deux faces résistantes ne sont pas créditées au moment résistant.",
      "M_{Rd,G}=M_{Rd,A}-N_{Ed}(d-h/2),\\qquad M_{Ed}\\le M_{Rd,G}",
      `M_{Ed}=${n(s.M)}\\,\\mathrm{kN\\,m},\\quad M_{Rd,G}=${n(s.MRd)}\\,\\mathrm{kN\\,m}`,
      `\\eta_M=${n(s.M / s.MRd)}${s.ok ? "\\le " : ">"}1`,
      s.ok
        ? "La section critique est justifiée dans ce plan."
        : "La section critique n’est pas justifiée.",
    );
  }
}

/** Actual final symmetric design, distinct from the optional course example. */
function columnInteractionDetails(b: ReportBlock[], r: RCResult, Ac: number) {
  const q = r.reinforcement,
    layout = q.layout;
  if (!r.circular) {
    heading(
      b,
      "Flexion composée — calcul des aciers retenus par combinaison et plan",
    );
    prose(
      b,
      "Le moteur cherche la plus petite aire identique sur les deux faces résistantes qui vérifie MRd(NEd) ≥ MEd. Il résout l’équilibre normal pour la position de l’axe neutre, puis recherche l’aire par dichotomie. Les données ci-dessous sont réévaluées par le même moteur d’interaction aux aires requises et réelles ; elles ne proviennent pas de l’équilibre de contrôle présenté ensuite.",
    );
    for (const v of r.verification.sections) {
      const t = v.design_trace;
      if (!t) {
        prose(
          b,
          `${v.combo}, plan ${v.plane} : relancer le calcul pour obtenir la trace détaillée du ferraillage final.`,
        );
        continue;
      }
      heading(b, `${v.combo} — plan ${v.plane}, ${t.section}`);
      const a = t.As_face_req_cm2,
        st = t.required;
      calc(
        b,
        "Actions et géométrie de la section résistante",
        "EC2 6.1 ; compression positive, moments au centre du béton",
        "Le moment inclut les imperfections et le second ordre lorsque ce dernier est requis. Le moment transporté autour de la nappe à la profondeur d sert uniquement à écrire l’équilibre de section.",
        "M_{Ed,A}=M_{Ed,G}+N_{Ed}(d-h/2)",
        `M_{Ed,A}=${n(t.MEd_kNm)}+${n(t.NEd_kN)}(${n(t.d_m)}-${n(t.h_m)}/2)`,
        `M_{Ed,A}=${n(t.MEd_kNm + t.NEd_kN * (t.d_m - t.h_m / 2))}\\,\\mathrm{kN\\,m}`,
        `Section : b = ${plain(t.b_m)} m ; h = ${plain(t.h_m)} m ; d = ${plain(t.d_m)} m ; d’ = ${plain(t.dp_m)} m. NEd = ${plain(t.NEd_kN)} kN ; MEd = ${plain(t.MEd_kNm)} kN·m.`,
      );
      if (a == null || !st) {
        prose(
          b,
          "Le moteur n’a pas trouvé d’état d’équilibre admissible pour l’aire requise. Aucun détail de résistance fictif n’est présenté pour ce cas.",
        );
        continue;
      }
      calc(
        b,
        "Compatibilité des déformations et contraintes des deux nappes",
        "EC2 3.1.7, 3.2.7 et 6.1 ; parabole-rectangle et palier horizontal",
        "La coordonnée y part de la fibre comprimée. Les contraintes d’acier sont signées : positives en compression, négatives en traction. Le moteur applique le champ de déformation du pivot B ou C selon la position de x.",
        "\\varepsilon_s(y)=\\varepsilon_{haut}(x)\\frac{x-y}{x},\\quad\\sigma_s=\\max[-f_{yd};\\min(f_{yd};E_s\\varepsilon_s)]",
        `x=${n(st.x_m)}\\,\\mathrm m,\\quad\\varepsilon_{sc}=${n(st.epsilon_sc)},\\quad\\varepsilon_s=${n(st.epsilon_s)}`,
        `\\sigma_{sc}=${n(st.sigma_sc_MPa)}\\,\\mathrm{MPa},\\quad\\sigma_s=${n(st.sigma_s_MPa)}\\,\\mathrm{MPa}`,
      );
      prose(
        b,
        a <= 1e-9
          ? "Le besoin de résistance est nul : cet état décrit la capacité du béton sans aciers calculés, et non un état sous le seul moment appliqué. Le minimum et les barres réelles sont vérifiés ensuite."
          : st.sigma_s_MPa < 0
            ? "État résistant partiellement comprimé : la nappe à la profondeur d est tendue. Son effort intervient avec un signe négatif dans l’équilibre normal."
            : "État résistant avec deux nappes comprimées : les deux efforts d’acier s’ajoutent à la résultante du béton. La contrainte de chaque nappe est calculée ; elle n’est pas imposée égale à fyd.",
      );
      const partialConcrete = st.x_m <= t.h_m,
        lambda = 4 / ((7 * st.x_m) / t.h_m - 3),
        psi = 1 - (4 * lambda ** 2) / 21,
        delta = (0.5 - (8 * lambda ** 2) / 49) / psi;
      calc(
        b,
        "Intégration de la zone de béton comprimée",
        "EC2 3.1.7 ; parabole-rectangle n = 2, fck ≤ 50 MPa",
        partialConcrete
          ? "L’axe neutre est dans la section. L’intégration comprend le palier supérieur sur 3x/7 et la parabole sur 4x/7. Les coefficients ci-dessous sont ceux du diagramme réellement intégré par le moteur."
          : "L’axe neutre est hors de la section. Le pivot C fixe la déformation à 2 ‰ au niveau 3h/7. Les coefficients ψ et δG résultent de l’intégration sur la hauteur h.",
        partialConcrete
          ? "F_c=10^3\\frac{17}{21}bxf_{cd},\\quad y_c=\\frac{99}{238}x"
          : "\\lambda=\\frac{4}{7x/h-3},\\quad\\psi=1-\\frac{4\\lambda^2}{21},\\quad\\delta_G=\\frac{1/2-8\\lambda^2/49}{\\psi},\\quad F_c=10^3\\psi bhf_{cd},\\quad y_c=\\delta_Gh",
        partialConcrete
          ? `F_c=10^3\\times\\frac{17}{21}\\times${n(t.b_m)}\\times${n(st.x_m)}\\times${n(r.materials.fcd)},\\quad y_c=\\frac{99}{238}\\times${n(st.x_m)}`
          : `\\lambda=${n(lambda)},\\quad\\psi=${n(psi)},\\quad\\delta_G=${n(delta)},\\quad F_c=10^3\\times${n(psi)}\\times${n(t.b_m)}\\times${n(t.h_m)}\\times${n(r.materials.fcd)}`,
        `F_c=${n(st.Fc_kN)}\\,\\mathrm{kN},\\quad y_c=${n(st.yc_m)}\\,\\mathrm m`,
      );
      calc(
        b,
        "Résultante du béton et équilibres de N et M",
        "EC2 6.1 ; intégration du diagramme comprimé",
        "Le béton tendu est négligé. La résultante et son centre de pression proviennent de l’intégration du diagramme parabole-rectangle. Les mêmes aires par face sont utilisées dans les deux équations ; les unités sont kN, m, MPa et cm².",
        "N_{Rd}=F_c+0.1A(\\sigma_{sc}+\\sigma_s),\\quad M_{Rd,A}=F_c(d-y_c)+0.1A\\sigma_{sc}(d-d')",
        `N_{Rd}=${n(st.Fc_kN)}+0.1\\times${n(a)}(${n(st.sigma_sc_MPa)}+${n(st.sigma_s_MPa)})`,
        `N_{Rd}=${n(st.N_kN)}\\,\\mathrm{kN},\\quad M_{Rd,A}=${n(st.MA_kNm)}\\,\\mathrm{kN\\,m}`,
        `Fc = ${plain(st.Fc_kN)} kN ; yc = ${plain(st.yc_m)} m. Sous cet effort normal, MRd au centre du béton = ${plain(st.MRd_kNm)} kN·m.`,
      );
      calc(
        b,
        "Application numérique de l’équilibre du moment",
        "EC2 6.1 ; moment autour de la nappe à la profondeur d",
        "L’effort de la nappe située à d ne crée aucun moment autour de cette même nappe. Le retour au centre du béton retranche le moment de transport de NEd.",
        "M_{Rd,A}=F_c(d-y_c)+0.1A\\sigma_{sc}(d-d'),\\quad M_{Rd,G}=M_{Rd,A}-N_{Ed}(d-h/2)",
        `M_{Rd,A}=${n(st.Fc_kN)}(${n(t.d_m)}-${n(st.yc_m)})+0.1\\times${n(a)}\\times${n(st.sigma_sc_MPa)}(${n(t.d_m)}-${n(t.dp_m)})`,
        `M_{Rd,A}=${n(st.MA_kNm)}\\,\\mathrm{kN\\,m},\\quad M_{Rd,G}=${n(st.MRd_kNm)}\\,\\mathrm{kN\\,m}`,
      );
      if (a > 1e-9 && Math.abs(st.sigma_sc_MPa) > 1e-9)
        calc(
          b,
          "Section d’acier calculée par face résistante",
          "EC2 6.1 ; solution numérique symétrique sous NEd et MEd",
          "À la solution, l’équilibre du moment permet de relire l’aire obtenue par dichotomie. x et les contraintes dépendent eux-mêmes de cette aire : cette expression n’est donc pas une formule directe indépendante du calcul d’équilibre.",
          "A=10\\frac{M_{Ed,A}-F_c(d-y_c)}{\\sigma_{sc}(d-d')}",
          `A=10\\frac{${n(st.MA_kNm)}-${n(st.Fc_kN)}(${n(t.d_m)}-${n(st.yc_m)})}{${n(st.sigma_sc_MPa)}(${n(t.d_m)}-${n(t.dp_m)})}`,
          `A_{s,face,req}=${n(a)}\\,\\mathrm{cm^2},\\quad 2A=${n(2 * a)}\\,\\mathrm{cm^2}`,
        );
      else
        prose(
          b,
          `Besoin de résistance par face : ${plain(a)} cm². Le minimum réglementaire et la disposition des barres restent à appliquer, même si le besoin calculé est nul.`,
        );
      if (a > 1e-9) {
        const tension = st.sigma_s_MPa < -1e-9,
          denominator = st.sigma_sc_MPa + st.sigma_s_MPa;
        if (tension || Math.abs(denominator) > 1e-9)
          calc(
            b,
            tension
              ? "Lecture de l’acier tendu par l’équilibre normal"
              : "Lecture des deux nappes comprimées par l’équilibre normal",
            "EC2 6.1 ; mêmes contraintes signées et même solution d’équilibre",
            tension
              ? "Avec σt = −σs > 0, on calcule d’abord l’acier fictif associé aux efforts comprimés, puis on retranche la contribution de NEd. Il s’agit d’une relecture de la solution symétrique As1 = As2 = A, pas d’un second dimensionnement indépendant."
              : "Le modèle impose χ = As1/As2 = 1. L’équilibre normal permet de retrouver l’aire par face avec les contraintes effectivement atteintes. Cette relation ne suppose pas la plastification des deux nappes.",
            tension
              ? "\\mathcal A_{s1}=\\frac{10F_c+A\\sigma_{sc}}{\\sigma_t},\\quad A_{s1}=\\mathcal A_{s1}-\\frac{10N_{Ed}}{\\sigma_t}"
              : "A_{s2}=\\frac{10(N_{Ed}-F_c)}{\\sigma_{sc}+\\chi\\sigma_s},\\quad\\chi=1,\\quad A_{s1}=\\chi A_{s2}",
            tension
              ? `A_{s1}=\\frac{10\\times${n(st.Fc_kN)}+${n(a)}\\times${n(st.sigma_sc_MPa)}-10\\times${n(t.NEd_kN)}}{${n(-st.sigma_s_MPa)}}`
              : `A_{s2}=\\frac{10(${n(t.NEd_kN)}-${n(st.Fc_kN)})}{${n(st.sigma_sc_MPa)}+${n(st.sigma_s_MPa)}}`,
            `A_{s1}=A_{s2}=${n(a)}\\,\\mathrm{cm^2}`,
          );
      }
      const real = t.retained;
      if (real)
        calc(
          b,
          "Vérification avec les aciers réellement disposés",
          "EC2 6.1 ; nouvel équilibre de section sous le même NEd",
          "Le remplacement de l’aire théorique par les barres choisies déplace l’axe neutre et modifie les contraintes. Le moteur recalcule donc la capacité avec l’aire réelle par face ; il ne multiplie pas simplement le moment théorique par un ratio d’aires.",
          "M_{Rd,G}=F_{c,reel}(d-y_{c,reel})+0.1A_{face,reel}\\sigma_{sc,reel}(d-d')-N_{Ed}(d-h/2)",
          `M_{Rd,G}=${n(real.Fc_kN)}(${n(t.d_m)}-${n(real.yc_m)})+0.1\\times${n(t.As_face_real_cm2)}\\times${n(real.sigma_sc_MPa)}(${n(t.d_m)}-${n(t.dp_m)})-${n(t.NEd_kN)}(${n(t.d_m)}-${n(t.h_m)}/2)`,
          `M_{Rd,G}=${n(real.MRd_kNm)}\\,\\mathrm{kN\\,m}${real.MRd_kNm + 1e-6 >= t.MEd_kNm ? "\\ge " : "<"}M_{Ed,G}=${n(t.MEd_kNm)}\\,\\mathrm{kN\\,m}`,
          `Aire réelle de la face dans ce plan : ${plain(t.As_face_real_cm2)} cm² ; x réel = ${plain(real.x_m)} m ; σsc réel = ${plain(real.sigma_sc_MPa)} MPa ; σs réel = ${plain(real.sigma_s_MPa)} MPa. Cette vérification par plan ne remplace pas les autres contrôles du poteau.`,
        );
    }
  }
  heading(b, "Enveloppe des besoins et choix des barres réelles");
  if (!r.circular)
    calc(
      b,
      "Enveloppe des aciers dans les deux plans",
      "EC2 6.1 et 9.5.2 ; armatures symétriques du modèle",
      "Le besoin par face est enveloppé sur toutes les sections et combinaisons de chaque plan. Le maximum des besoins totaux des deux plans et du minimum réglementaire est retenu. La disposition doit aussi satisfaire séparément le besoin de chaque face.",
      "A_{s,req}=\\max(2A_{face,y};2A_{face,z};A_{s,min})",
      `A_{s,req}=\\max(2\\times${n(q.As_face_req_y_cm2)};2\\times${n(q.As_face_req_z_cm2)};${n(q.As_min_tot_cm2)})`,
      `A_{s,req}=${n(q.As_req_tot_cm2)}\\,\\mathrm{cm^2}`,
    );
  const phi = layout.phi,
    phiI = layout.phi_i ?? phi,
    realFormula = r.circular
      ? "A_{s,reel}=n\\frac{\\pi\\phi^2}{400}"
      : "A_{s,reel}=4\\frac{\\pi\\phi_c^2}{400}+(n-4)\\frac{\\pi\\phi_i^2}{400}";
  calc(
    b,
    "Nomenclature et section réellement disposée",
    "EC2 8.2 et 9.5.2 ; diamètres en mm, aires en cm²",
    (r.circular
      ? "Les barres longitudinales sont réparties sur le périmètre de la section circulaire. "
      : "Les barres d’angle et les barres intermédiaires sont comptées sans doublon. ") +
      "La disposition est contrôlée vis-à-vis des besoins par face, du minimum total, de l’enrobage et des espacements. Le mode de vérification conserve les barres imposées ; il ne les optimise pas silencieusement.",
    realFormula,
    r.circular
      ? `A_{s,reel}=${n(layout.n)}\\frac{\\pi\\times${n(phi)}^2}{400}`
      : `A_{s,reel}=4\\frac{\\pi\\times${n(phi)}^2}{400}+${n(layout.n - 4)}\\frac{\\pi\\times${n(phiI)}^2}{400}`,
    `A_{s,reel}=${n(layout.As_prov)}\\,\\mathrm{cm^2},\\quad A_{s,req}=${n(q.As_req_tot_cm2)}\\,\\mathrm{cm^2}`,
  );
  calc(
    b,
    "Taux d’armatures et maximum en zone courante",
    "EC2 9.5.2 ; limite courante, recouvrement traité séparément",
    "La section réelle est comparée à la limite de 4 % du béton. Les longueurs sont en m et les aires d’acier en cm². La présence de plus d’acier que le minimum ne suffit pas : les vérifications de résistance et de stabilité doivent également être satisfaites.",
    "A_{s,max}=400A_c,\\qquad\\rho=\\frac{10^{-4}A_{s,reel}}{A_c}",
    `A_{s,max}=400\\times${precise(Ac)},\\quad\\rho=10^{-4}\\times${n(layout.As_prov)}/${precise(Ac)}`,
    `A_{s,max}=${n(400 * Ac)}\\,\\mathrm{cm^2},\\quad\\rho=${n((layout.As_prov / (10000 * Ac)) * 100)}\\,\\%`,
  );
}

export function shearDetails(b: ReportBlock[], m: RCBeamModel, r: RCResult) {
  const bw = m.section.bw_cm / 100,
    mat = r.materials,
    alpha = (m.detailing.alpha_deg * Math.PI) / 180,
    ca = 1 / Math.tan(alpha);
  for (const [i, span] of r.shear.entries())
    for (const c of span.critical) {
      heading(b, `Travée ${i + 1} — effort tranchant côté ${c.side}`);
      const d = r.spans[i].d_mm / 1000;
      prose(
        b,
        "VEd non réduit sert à vérifier la bielle comprimée. L’effort réduit au voisinage de l’appui sert au calcul des cadres ; ces deux valeurs ne sont jamais interverties. La minoration concerne ici les charges réparties du modèle.",
      );
      calc(
        b,
        "1. Résistance sans armatures calculées",
        "EC2 6.2.2 (6.2a–6.3N), NEd = 0",
        "La résistance du béton est le maximum des deux expressions. Le minimum d’armatures d’âme reste applicable à la poutre même lorsque cette résistance n’est pas dépassée.",
        "V_{Rd,c}=10^3b_wd\\max[0.12k(100\\rho_lf_{ck})^{1/3};0.035k^{3/2}\\sqrt{f_{ck}}]",
        `k=${n(c.k)},\\quad\\rho_l=${n(c.rho_l)},\\quad b_w=${n(bw)}\\,\\mathrm m,\\quad d=${n(d)}\\,\\mathrm m`,
        `V_{Rd,c}=\\max(${n(c.VRdc1_kN)};${n(c.VRdc2_kN)})=${n(c.VRdc_kN)}\\,\\mathrm{kN}`,
        c.Vreduced_kN <= c.VRdc_kN
          ? "VEd,red ≤ VRd,c : les cadres minimaux gouvernent."
          : "VEd,red > VRd,c : des cadres calculés sont nécessaires.",
      );
      calc(
        b,
        "2. Angle des bielles et compression du béton",
        "EC2 6.2.3 (6.9) ; αcw = 1",
        "L’angle retenu est borné par 1 ≤ cot θ ≤ 2,5. Si la compression des bielles échoue, augmenter uniquement les cadres ne suffit pas.",
        "\\nu_1=0.6(1-f_{ck}/250),\\quad V_{Rd,max}=10^3\\frac{b_wz\\nu_1f_{cd}(\\cot\\theta+\\cot\\alpha)}{1+\\cot^2\\theta}",
        `\\nu_1=${n(c.nu1)},\\quad z=${n(c.z_mm / 1000)}\\,\\mathrm m,\\quad\\cot\\theta=${n(c.cot_theta)},\\quad\\cot\\alpha=${n(ca)}`,
        `V_{Ed}=${n(c.VEd_kN)}\\,\\mathrm{kN}${c.VEd_kN <= c.VRdmax_kN ? "\\le " : ">"}V_{Rd,max}=${n(c.VRdmax_kN)}\\,\\mathrm{kN}`,
      );
      calc(
        b,
        "3. Section d’armatures transversales par longueur",
        "EC2 6.2.3 et 9.2.2",
        "Le besoin du treillis est comparé au minimum. La grandeur Asw/s est présentée en cm²/m ; l’espacement reste en cm.",
        "(A_{sw}/s)_{calc}=10\\frac{V_{Ed,red}}{z f_{yd}(\\cot\\theta+\\cot\\alpha)\\sin\\alpha}",
        `V_{Ed,red}=${n(c.Vreduced_kN)}\\,\\mathrm{kN},\\quad z=${n(c.z_mm / 1000)}\\,\\mathrm m,\\quad f_{yd}=${n(mat.fyd)}\\,\\mathrm{MPa}`,
        `(A_{sw}/s)_{retenu}=${n(c.Asw_per_s_mm2_mm * 10)}\\,\\mathrm{cm^2/m},\\quad(A_{sw}/s)_{min}=${n(c.minimum_mm2_mm * 10)}\\,\\mathrm{cm^2/m}`,
      );
      calc(
        b,
        "4. Choix du cadre et espacement",
        "EC2 9.2.2 ; arrondi constructif inférieur",
        "L’aire de tous les brins est divisée par le besoin linéique puis limitée par les espacements constructifs. Le pas est arrondi vers le bas avant la répartition le long de la travée.",
        "A_{sw}=n_b\\pi\\phi_t^2/4,\\quad s\\le\\min(A_{sw}/(A_{sw}/s)_{req};s_{max})",
        `A_{sw}=${m.detailing.branches}\\times\\pi\\times${m.detailing.phi_t_mm}^2/4=${n(c.Asw_mm2 / 100)}\\,\\mathrm{cm^2}`,
        `s=${n(c.spacing_mm / 10)}\\,\\mathrm{cm},\\quad s_{max}=${n(c.maximum_spacing_mm / 10)}\\,\\mathrm{cm}`,
      );
      calc(
        b,
        "5. Décalage pour l’épure des barres",
        "EC2 9.2.1.3",
        "Le décalage est utilisé pour l’arrêt et l’ancrage des barres longitudinales, et ne constitue pas une modification de l’enveloppe d’analyse.",
        "a_l=\\frac z2(\\cot\\theta-\\cot\\alpha)",
        `a_l=\\frac{${n(c.z_mm / 1000)}}2(${n(c.cot_theta)}-${n(ca)})`,
        `a_l=${n(c.shift_mm / 1000)}\\,\\mathrm m`,
      );
    }
}

export function serviceStressDetails(
  b: ReportBlock[],
  m: RCModel,
  r: RCResult,
) {
  if (m.kind === "rc-column") {
    prose(
      b,
      "Contraintes ELS du poteau : non calculées par le moteur de poteau actuel. La combinaison quasi permanente utilisée pour le fluage du second ordre n’est pas une vérification des contraintes ELS. Aucune conformité ELS n’est déduite de la seule résistance ELU.",
    );
    return;
  }
  for (const s of [...r.spans, ...r.supports]) {
    heading(b, `${s.label} — contraintes ELS caractéristiques`);
    const q = s.service;
    if (!q) {
      prose(
        b,
        "Contrôle désactivé ou non disponible : aucune conclusion ELS pour cette section.",
      );
      continue;
    }
    const d = s.actual_d_mm / 1000;
    calc(
      b,
      "1. Décision de fissuration",
      "EC2 7.1–7.2 ; section homogénéisée du profil",
      "Le béton tendu est conservé pour le premier passage. Si sa contrainte dépasse fct,eff, un second calcul néglige le béton tendu et recherche l’axe neutre de la section fissurée.",
      "\\sigma_{ct,I}=10^{-3}M_{ser}(h-v_I)/I_I,\\qquad\\sigma_{ct,I}\\mathrel{\\lessgtr} f_{ct,eff}",
      `M_{ser}=${n(s.Mser_kNm)}\\,\\mathrm{kN\\,m},\\quad\\alpha_e=${n(r.materials.ae)}`,
      `\\sigma_{ct,I}=${n(q.initial_tension_MPa)}\\,\\mathrm{MPa},\\quad f_{ct,eff}=${n(q.fct_eff_MPa)}\\,\\mathrm{MPa}`,
      q.cracked
        ? "Section fissurée : béton tendu négligé dans le calcul des contraintes."
        : "Section non fissurée dans la combinaison examinée.",
    );
    calc(
      b,
      "2. Axe neutre et inertie retenus",
      "EC2 7.2 ; section homogénéisée élastique",
      "L’équilibre du premier moment des aires homogénéisées définit l’axe neutre. L’inertie comprend le béton actif et les deux nappes réelles, y compris la géométrie de la table si elle existe.",
      q.cracked
        ? "\\int_{A_{c,comp}}(x-y)\\,dA+\\alpha_e A_{s2}(x-d')-\\alpha_e A_{s1}(d-x)=0"
        : "v_I=\\frac{S_c+\\alpha_e(A_{s1}d+A_{s2}d')}{A_c+\\alpha_e(A_{s1}+A_{s2})}",
      `A_{s1}=${n(s.tension.area_mm2 / 100)}\\,\\mathrm{cm^2},\\quad A_{s2}=${n(s.compression.area_mm2 / 100)}\\,\\mathrm{cm^2}`,
      `x=${n(q.x_mm / 1000)}\\,\\mathrm m,\\quad I=${n(q.I_mm4 * 1e-12)}\\,\\mathrm{m^4}`,
    );
    calc(
      b,
      "3. Contraintes du béton et de l’acier",
      "EC2 7.2 ; combinaison caractéristique",
      "Les contraintes proviennent du moment de service et du ferraillage réellement présent à la section. La note applique conservativement la borne 0,6 fck à toutes les expositions ; l’EC2 la recommande notamment pour XD, XF et XS. Le profil ELU de dimensionnement conserve ses propres hypothèses.",
      "\\sigma_c=10^{-3}M_{ser}x/I,\\qquad\\sigma_s=\\alpha_e10^{-3}M_{ser}|d-x|/I",
      `\\sigma_s=${n(r.materials.ae)}\\times10^{-3}\\times${n(s.Mser_kNm)}\\frac{|${n(d)}-${n(q.x_mm / 1000)}|}{${n(q.I_mm4 * 1e-12)}}`,
      `\\sigma_c=${n(q.sigma_c_MPa)}\\,\\mathrm{MPa},\\quad\\sigma_s=${n(q.sigma_s_MPa)}\\,\\mathrm{MPa}`,
      `Limite acier : ${q.sigma_s_limit_MPa} MPa. ${q.sigma_c_limit_MPa == null ? "Pas de limitation du béton activée dans ce profil ; cela ne vaut pas vérification générale du fluage non linéaire." : `Limite béton : ${q.sigma_c_limit_MPa} MPa.`} ${q.ok ? "Contrôle calculé satisfait." : "Contrôle non satisfait."}`,
    );
    b.push({
      kind: "table",
      headers: [
        "Contrôle ELS caractéristique",
        "Valeur (MPa)",
        "Limite (MPa)",
        "Statut",
      ],
      rows: [
        [
          "Compression du béton : σc ≤ 0,6 fck",
          plain(q.sigma_c_MPa),
          plain(0.6 * r.materials.fck),
          q.sigma_c_MPa <= 0.6 * r.materials.fck + 1e-8
            ? "Satisfait"
            : "Non satisfait",
        ],
        [
          "Traction des aciers : σs ≤ 0,8 fyk",
          plain(q.sigma_s_MPa),
          plain(0.8 * r.materials.fyk),
          q.sigma_s_MPa <= 0.8 * r.materials.fyk + 1e-8
            ? "Satisfait"
            : "Non satisfait",
        ],
      ],
    });
  }
}

export function serviceabilityDetails(
  b: ReportBlock[],
  m: RCModel,
  r: RCResult,
  full: boolean,
) {
  heading(b, "Maîtrise de la déformation et de la fissuration");
  const data = r.serviceability;
  if (m.kind === "rc-column" || !data) {
    prose(
      b,
      m.kind === "rc-column"
        ? "Ouverture des fissures et déformation ELS du poteau : non calculées. Le second ordre présenté au chapitre stabilité est une vérification ELU ; il ne valide pas ces deux ELS. Les déformations imposées, le retrait et la flexion déviée demandent une étude distincte."
        : "Contrôles non demandés dans cette étude. Activer séparément la fissuration et la maîtrise de déformation dans Matériaux → Vérifications de service ; aucune conformité n’est présumée.",
    );
    return;
  }
  for (const s of data.assumptions) prose(b, s);
  if (data.curvature?.length)
    b.push({
      kind: "table",
      headers: [
        "Vérification du fluage linéaire",
        "σc,QP max (MPa)",
        "0,45 fck (MPa)",
        "Statut",
      ],
      rows: data.curvature.map((c: any) => [
        c.label,
        c.sigma_c_qp_MPa == null ? "Non calculé" : plain(c.sigma_c_qp_MPa),
        plain(0.45 * r.materials.fck),
        c.sigma_c_qp_MPa == null
          ? "Non vérifié"
          : c.sigma_c_qp_MPa <= 0.45 * r.materials.fck + 1e-8
            ? "Satisfait"
            : "Non satisfait",
      ]),
    });

  b.push({
    kind: "table",
    headers: ["Section / contrôle", "Valeur", "Limite", "État"],
    rows: [
      ...data.cracking.map((c: any) => [
        `${c.label} · fissures ${c.negative ? "nappe haute" : "nappe basse"}`,
        c.wk_cm == null ? "Non calculé" : `${n(c.wk_cm)} cm`,
        `${n(data.wmax_cm)} cm`,
        c.ok ? "Satisfait" : "À corriger / non justifié",
      ]),
      ...(data.curvature ?? []).map((c: any) => [
        `${c.label} · flèche finale QP`,
        c.final_cm == null ? "Non calculée" : `${n(c.final_cm)} cm`,
        c.limit_cm == null ? "—" : `${n(c.limit_cm)} cm (L/${c.limit_divisor})`,
        c.ok ? "Satisfait" : c.verified ? "À corriger" : "Non justifié",
      ]),
      ...data.deflection.map((c: any) => [
        `${c.label} · L/d`,
        c.ratio == null ? "Non calculé" : n(c.ratio),
        c.limit == null ? "Hors domaine" : n(c.limit),
        c.ok ? "Dispense satisfaite" : "Calcul détaillé nécessaire",
      ]),
    ],
  });
  if (!data.cracking.length)
    prose(b, "Ouverture des fissures : contrôle désactivé.");
  if (!data.deflection.length)
    prose(b, "Maîtrise de déformation par L/d : contrôle désactivé.");
  if (!full) return;
  for (const c of data.cracking) {
    heading(
      b,
      `${c.label} — fissuration ${c.negative ? "en nappe haute" : "en nappe basse"}`,
    );
    if (c.reason) {
      prose(b, c.reason);
      continue;
    }
    prose(
      b,
      `Section gouvernante parmi ${c.stations} stations examinées, aux abscisses de maxima, changements de barres et points du maillage : x = ${c.x_station_m} m. Disposition ${c.case}. La combinaison de service reste élastique, sans redistribution ELU.`,
    );
    calc(
      b,
      "1. Moment quasi permanent",
      "EN 1990 ; EC2 7.3",
      "Le coefficient ψ2 est un paramètre du projet à confirmer selon la catégorie d’usage. Il ne remplace pas le coefficient ELU 1,5.",
      "q_{qp}=g+\\psi_2q,\\qquad M_{qp}=M(q_{qp})",
      `\\psi_2=${n(data.psi2)},\\quad x=${n(c.x_station_m)}\\,\\mathrm m`,
      `|M_{qp}|=${n(c.Mqp_kNm)}\\,\\mathrm{kN\\,m}`,
    );
    if (!c.cracked) {
      prose(
        b,
        "La section reste non fissurée sous cette combinaison : l’ouverture calculée due aux charges est nulle. Cette conclusion ne couvre pas les déformations imposées ou la fissuration précoce.",
      );
      continue;
    }
    calc(
      b,
      "2. Zone efficace de béton tendu",
      "EC2 7.3.2 et 7.3.4",
      "Seules les barres réellement présentes et comprises dans la hauteur efficace sont créditées. Pour les diamètres composés, le diamètre équivalent est pondéré par leur aire.",
      "h_{c,eff}=\\min[2.5(h-d);(h-x)/3;h/2],\\quad\\rho_{p,eff}=A_s/A_{c,eff}",
      `A_{c,eff}=${n(c.Aceff_cm2)}\\,\\mathrm{cm^2},\\quad A_s=${n(c.As_eff_cm2)}\\,\\mathrm{cm^2}`,
      `h_{c,eff}=${n(c.hceff_m)}\\,\\mathrm m,\\quad\\rho_{p,eff}=${n(c.rho_eff)}`,
    );
    calc(
      b,
      "3. Espacement maximal des fissures",
      "EC2 7.3.4 (7.11), éventuellement borne (7.14)",
      "Barres à haute adhérence, flexion simple : k1 = 0,8 ; k2 = 0,5 ; k3 = 3,4 ; k4 = 0,425. L’enrobage c est mesuré jusqu’aux aciers longitudinaux, cadre inclus.",
      "s_{r,max}=k_3c+k_1k_2k_4\\phi_{eq}/\\rho_{p,eff},\\quad\\phi_{eq}=\\frac{\\sum n_i\\phi_i^2}{\\sum n_i\\phi_i}",
      `s_{r,max}=[3.4\\times${n(c.cover_long_mm)}+0.8\\times0.5\\times0.425\\times${n(c.phi_eq_mm)}/${n(c.rho_eff)}]/10`,
      `s_{r,max}=${n(c.sr_max_cm)}\\,\\mathrm{cm}`,
      c.wide_spacing
        ? "Espacement de barres élevé : le plus grand de la formule et de 1,3(h − x) est conservé par prudence."
        : "Les barres satisfont le domaine d’espacement de la formule (7.11).",
    );
    calc(
      b,
      "4. Déformation différentielle acier / béton",
      "EC2 7.3.4 (7.9), chargement de longue durée",
      "Le tension stiffening est pris en compte avec kt = 0,4. L’écart moyen de déformation ne descend pas sous 0,6 σs / Es.",
      "\\varepsilon_{sm}-\\varepsilon_{cm}=\\max\\left[\\frac{\\sigma_s-k_tf_{ct,eff}(1+\\alpha_e\\rho)/\\rho}{E_s};\\frac{0.6\\sigma_s}{E_s}\\right]",
      `\\sigma_s=${n(c.sigma_s_MPa)}\\,\\mathrm{MPa},\\quad f_{ct,eff}=${n(r.materials.fctm)}\\,\\mathrm{MPa},\\quad\\alpha_e=${n(r.materials.ae)},\\quad\\rho=${n(c.rho_eff)}`,
      `\\varepsilon_{sm}-\\varepsilon_{cm}=${n(c.epsilon_diff)}`,
    );
    calc(
      b,
      "5. Ouverture calculée et conclusion",
      "EC2 7.3.4 (7.8) ; limite choisie pour le projet",
      "L’ouverture admissible doit être confirmée selon l’exposition et les exigences du projet. Elle est conservée en cm conformément aux unités du projet.",
      "w_k=s_{r,max}(\\varepsilon_{sm}-\\varepsilon_{cm})\\le w_{max}",
      `w_k=${n(c.sr_max_cm)}\\times${n(c.epsilon_diff)}`,
      `w_k=${n(c.wk_cm)}\\,\\mathrm{cm}${c.ok ? "\\le " : ">"}w_{max}=${n(c.wmax_cm)}\\,\\mathrm{cm}`,
      c.ok
        ? "Ouverture calculée satisfaite à la section gouvernante examinée."
        : "Ouverture calculée excessive : modifier le ferraillage ou le modèle.",
    );
  }
  for (const c of data.deflection) {
    heading(b, `${c.label} — maîtrise de déformation par L/d`);
    if (c.reason) {
      prose(b, c.reason);
      continue;
    }
    calc(
      b,
      "1. Taux d’armatures requis",
      "EC2 7.4.2 (7.16a–b)",
      "Les taux ρ et ρ′ sont calculés avec les aires requises en résistance, pas avec un acier de montage arbitraire. La hauteur utile correspond aux barres réellement présentes à mi-travée.",
      "\\rho=A_{s,req}/(b_wd),\\quad\\rho'=A'_{s,req}/(b_wd),\\quad\\rho_0=10^{-3}\\sqrt{f_{ck}}",
      `d=${n(c.d_m)}\\,\\mathrm m,\\quad f_{ck}=${n(r.materials.fck)}\\,\\mathrm{MPa}`,
      `\\rho=${n(c.rho)},\\quad\\rho'=${n(c.rho_prime)},\\quad\\rho_0=${n(c.rho0)}`,
    );
    calc(
      b,
      "2. Rapport limite de référence",
      `EC2 7.4.2 (${c.branch}) ; tableau 7.4N`,
      "K = 1 pour une travée simple, 1,3 pour une travée de rive continue et 1,5 pour une travée intérieure. Une travée unique encastrée garde K = 1 par prudence dans ce profil.",
      c.branch === "7.16a"
        ? "(L/d)_0=K[11+1.5\\sqrt{f_{ck}}\\rho_0/\\rho+3.2\\sqrt{f_{ck}}(\\rho_0/\\rho-1)^{3/2}]"
        : "(L/d)_0=K[11+1.5\\sqrt{f_{ck}}\\rho_0/(\\rho-\\rho')+\\sqrt{f_{ck}}\\sqrt{\\rho'/\\rho_0}/12]",
      `K=${n(c.K)},\\quad\\rho=${n(c.rho)},\\quad\\rho_0=${n(c.rho0)}`,
      `(L/d)_0=${n(c.base_ratio)}`,
    );
    calc(
      b,
      "3. Corrections et conclusion",
      "EC2 7.4.2 (7.17) ; plafonnement prudent de l’application",
      "La correction acier utilise l’estimation de contrainte σs = (5/8) fyk As,req/As,prov. Son facteur 310/σs est plafonné à 1,5 par prudence. La table large du T et les longues portées avec cloisons fragiles ont leurs corrections propres.",
      "(L/d)_{lim}=(L/d)_0\\min(1.5;310/\\sigma_s)C_TC_{cloisons}",
      `(L/d)_{lim}=${n(c.base_ratio)}\\times${n(c.steel_factor)}\\times${n(c.flange_factor)}\\times${n(c.partition_factor)}`,
      `L/d=${n(c.ratio)}${c.ok ? "\\le " : ">"}(L/d)_{lim}=${n(c.limit)}`,
      c.ok
        ? "La dispense de calcul détaillé est satisfaite dans ce domaine. Il ne s’agit pas d’une valeur calculée de flèche."
        : "Dispense non satisfaite : un calcul détaillé de déformation avec fissuration, fluage et retrait est nécessaire.",
    );
  }
  for (const c of data.curvature ?? []) {
    heading(b, `${c.label} — calcul de la flèche par courbures`);
    if (c.final_cm == null) {
      prose(b, c.reason);
      continue;
    }
    prose(
      b,
      `Calcul sous ${c.case}, combinaison quasi permanente. Intégration des courbures par morceaux, avec stations aux changements de barres. Les moments d’appui de service sont résolus par continuité des rotations, sans redistribution ELU. Maximum final à x = ${n(c.x_m)} m. L’extrême instantané est recherché séparément parmi les cas de charge.`,
    );
    calc(
      b,
      "Module effectif et retrait",
      "EC2 3.1.3, 7.4.3 (7.20)",
      "Ecm automatique : 22 000 [(fck + 8)/10]^0,3 MPa pour granulats de quartzite, ou valeur saisie. φ et le retrait libre total sont des hypothèses à confirmer, pas des valeurs déduites de l’humidité ou de l’âge.",
      "E_{c,eff}=E_{cm}/(1+\\varphi)",
      `E_{c,eff}=${n(c.Ecm_MPa)}/(1+${n(c.creep_phi)}),\\quad\\varepsilon_{cs}=${n(c.shrinkage_micro)}\\times10^{-6}`,
      `E_{c,eff}=${n(c.Ec_eff_MPa)}\\,\\mathrm{MPa}`,
    );
    calc(
      b,
      "États non fissuré et fissuré",
      "EC2 7.4.3 ; sections homogénéisées",
      "Les aciers sont ceux réellement présents à chaque station. L’état I conserve le béton tendu ; l’état II l’ignore et résout l’axe neutre par équilibre. Convention de calcul : béton brut + αe As. Le moment de première fissuration utilise Ecm à 28 jours, sans historique de fissuration antérieur.",
      "\\alpha_e=E_s/E_{c,eff},\\quad M_{cr}=f_{ctm}I_{I,inst}/(h-x_{I,inst})",
      `M_{cr}=1000\\times${n(r.materials.fctm)}\\times${n(c.I1_inst_m4)}/(${n(c.h_m)}-${n(c.x1_inst_m)})`,
      `I_I=${n(c.I1_m4)}\\,\\mathrm{m^4},\\quad I_{II}=${n(c.I2_m4)}\\,\\mathrm{m^4}`,
      `Axes neutres depuis la face comprimée : xI = ${plain(c.x1_m)} m, xII = ${plain(c.x2_m)} m ; Mcr = ${plain(c.Mcr_kNm)} kN·m.`,
    );
    calc(
      b,
      "Interpolation des courbures",
      "EC2 7.4.3 (7.18–7.19)",
      "ζ = 0 avant première fissuration ; après fissuration, β = 1 pour l’instantané et β = 0,5 pour le chargement de longue durée. Chaque cas réel est intégré séparément : une enveloppe de moments n’est jamais intégrée.",
      "\\zeta=1-\\beta(M_{cr}/M)^2,\\qquad\\kappa_M=\\frac{M}{E_{c,eff}}\\left(\\frac{1-\\zeta}{I_I}+\\frac{\\zeta}{I_{II}}\\right)",
      `M=${n(c.M_kNm)}\\,\\mathrm{kN\\,m},\\quad M_{cr}=${n(c.Mcr_kNm)}\\,\\mathrm{kN\\,m},\\quad\\beta=${n(c.beta)},\\quad\\zeta=${n(c.zeta)}`,
      `\\kappa_M=${n(c.load_curvature_per_m)}\\,\\mathrm{m^{-1}}`,
    );
    calc(
      b,
      "Courbure de retrait",
      "EC2 7.4.3 (7.21)",
      "S est le moment statique algébrique des aciers par rapport à l’axe neutre de l’état considéré. Le retrait est positif en contraction ; son effet peut amplifier ou réduire une courbure selon la dissymétrie des nappes. Les déplacements d’appui sont nuls, les rotations continues et les rotations d’encastrement nulles.",
      "\\kappa_{cs}=\\varepsilon_{cs}\\alpha_e\\left[(1-\\zeta)S_I/I_I+\\zeta S_{II}/I_{II}\\right],\\quad v''=-(\\kappa_M+\\kappa_{cs})",
      `\\varepsilon_{cs}=${n(c.shrinkage_micro)}\\times10^{-6},\\quad\\alpha_e=${n(c.alpha_e)},\\quad S_I=${n(c.S1_m3)}\\,\\mathrm{m^3},\\quad S_{II}=${n(c.S2_m3)}\\,\\mathrm{m^3}`,
      `\\kappa_{cs}=${n(c.shrinkage_curvature_per_m)}\\,\\mathrm{m^{-1}},\\quad\\kappa=${n(c.curvature_per_m)}\\,\\mathrm{m^{-1}}`,
    );
    calc(
      b,
      "Intégration des courbures et compatibilité",
      "EC2 7.4.3 ; intégration numérique",
      "Dans chaque travée, les conditions de déplacement nul fixent la constante d’intégration. Les moments d’appui sont ajustés pour la continuité des rotations et les encastrements. La courbure est interpolée linéairement entre stations, puis intégrée exactement par morceaux.",
      "v(x)=\\frac{x}{L}\\int_0^L(L-s)\\kappa(s)\\,ds-\\int_0^x(x-s)\\kappa(s)\\,ds",
      `L=${n(c.L_m)}\\,\\mathrm m,\\quad x_{max,final}=${n(c.x_m)}\\,\\mathrm m,\\quad |\\Delta\\theta|_{max}=${n(c.residual_rad)}\\,\\mathrm{rad}`,
      `f_{inst,qp}=${n(c.instantaneous_cm)}\\,\\mathrm{cm},\\quad f_{final,qp}=${n(c.final_cm)}\\,\\mathrm{cm}`,
      `Convergence après ${c.iterations} itération(s). Maximum instantané : ${c.instantaneous_case}, x = ${plain(c.instantaneous_x_m)} m. ${c.reason || "Domaine du fluage linéaire et de l’acier élastique contrôlé aux stations de ce cas."}`,
    );
    calc(
      b,
      "Limite de flèche totale",
      "EC2 7.4.1 ; exigence choisie pour le projet",
      "L/250 est la valeur initiale proposée pour l’aspect et l’usage ; la limite applicable doit être confirmée. La flèche supplémentaire après pose des cloisons, souvent limitée à L/500, exige un historique de construction et n’est pas vérifiée ici.",
      "f_{final,qp}\\le f_{lim}=L/n",
      `f_{lim}=100\\times${n(c.L_m)}/${c.limit_divisor}`,
      `f_{lim}=${n(c.limit_cm)}\\,\\mathrm{cm}`,
      c.ok
        ? "Limite totale satisfaite dans les hypothèses retenues."
        : c.reason ||
            "Flèche finale supérieure à la limite choisie : revoir la section, les aciers ou les hypothèses.",
    );
  }
}
