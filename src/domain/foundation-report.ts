import { resolveFoundationActions } from "./foundation-actions";
import { soilIntervals } from "./foundation-soil";
import { foundationSoilSvg } from "./foundation-drawing";
import {
  numericVerification,
  verificationTable,
} from "./foundation-verification";
import type { ReportBlock } from "./report";
import { reportNumber } from "./report-format";
import { num, type Foundation, type foundationRows } from "./foundation";

type Calculation = ReturnType<typeof foundationRows>["calculation"];
const n = (x: number) => reportNumber(x, true);
const eq = (latex: string): ReportBlock => ({ kind: "formula", latex });
const text = (value: string): ReportBlock => ({ kind: "text", text: value });
const heading = (value: string): ReportBlock => ({
  kind: "heading",
  text: value,
});
const table = (headers: string[], rows: string[][]): ReportBlock => ({
  kind: "table",
  headers,
  rows,
});
const unit = (strip: boolean) => (strip ? "\\mathrm{kN/m}" : "\\mathrm{kN}");

export function foundationAnchorageBlocks(c: Calculation): ReportBlock[] {
  const axes = c.rc?.axes ?? [];
  if (!axes.length) return [];
  return [
    heading("Ancrage des barres aux deux extrémités"),
    text(
      "L’ancrage droit dispense de crochets si la longueur de calcul tient dans la longueur disponible, enrobage d’extrémité déduit. Bonne adhérence et coefficients α₁ à α₅ pris à 1.",
    ),
    eq(
      String.raw`f_{bd}=2.25f_{ctd},\quad l_{b,rqd}=\frac{\phi\sigma_s}{4f_{bd}},\quad l_{bd}=\max(l_{b,rqd},10\phi,0.10\,\mathrm{m})`,
    ),
    eq(String.raw`l_{disp}=X/4-0.175x-c_{nom}`),
    ...axes.flatMap((a) => [
      eq(
        String.raw`\text{Sens ${a.label}}\qquad \sigma_s=${n(a.sigma)}\;\mathrm{MPa},\quad f_{bd}=${n(a.fbd)}\;\mathrm{MPa}`,
      ),
      numericVerification(
        "Ancrage droit " + a.label,
        a.anchorage,
        a.available,
        "m",
      ),
    ]),
    verificationTable(
      ["Sens", "Disposition aux deux extrémités"],
      axes.map((a) => ({
        values: [
          a.label,
          a.straightAnchorageOK
            ? "Barres droites · crochets non requis"
            : a.hook?.verified
              ? "Crochets à 90° retenus"
              : "Crochets requis selon le critère · ancrage à justifier",
        ],
        verified: a.anchorageOK,
      })),
    ),
    ...(axes.some((a) => a.hook)
      ? [
          text(
            "Pour un crochet à 90°, l’effort Fbt par barre à reprendre au cintrage est le maximum de la traction de calcul diminuée de l’effort d’adhérence repris sur le tronçon droit. La longueur développée dans le coude et son retour est mesurée à l’axe. Mandrin vérifié selon EC2 §8.3, tableau 8.1N et équation (8.1).",
          ),
          eq(
            String.raw`F_{bt}=\max_{0\le p\le x_t}\left[F_{s,\max}\left(1-\frac{p^2}{x_0^2}\right)-\pi\phi f_{bd}(x_t-p)\right],\quad x_0=X/2-0.35x`,
          ),
          eq(
            String.raw`D_m\ge\max\left(D_{m,min},\;\frac{F_{bt}}{f_{cd}}\left[\frac{1}{a_b}+\frac{1}{2\phi}\right]\right),\qquad l_{coude}=\frac{\pi r}{2}+l_{retour}`,
          ),
        ]
      : []),
    ...axes.flatMap(({ label, hook }) => {
      if (!hook) return [];
      const checks = [
        {
          label: "Longueur développée du crochet",
          demand: hook.required,
          limit: hook.developed,
        },
        {
          label: "Diamètre intérieur du mandrin",
          demand: Math.max(hook.minMandrel, hook.concreteMandrel),
          limit: hook.mandrel,
        },
        {
          label: "Rayon dans le passage libre",
          demand: hook.radius,
          limit: hook.horizontal,
        },
        {
          label: "Hauteur du crochet sous enrobage",
          demand: hook.rise,
          limit: hook.vertical,
        },
        {
          label: "Longueur droite du retour",
          demand: hook.minTail,
          limit: hook.tail,
        },
      ];
      return [
        heading("Crochets à 90° · sens " + label),
        text(
          hook.verified
            ? "Crochet retenu à chaque extrémité. Le cintrage est disposé entre les deux premières barres perpendiculaires."
            : "Aucun mandrin essayé ne satisfait tous les contrôles. Valeurs du premier essai ci-dessous.",
        ),
        eq(
          String.raw`F_{bt}=${n(hook.force / 1000)}\;\mathrm{kN},\quad a_b=${n(hook.ab)}\;\mathrm{mm},\quad l_{retour}=${n(hook.tail)}\;\mathrm{mm}`,
        ),
        verificationTable(
          ["Contrôle du crochet", "Demande / valeur disponible (mm)"],
          checks.map((check) => ({
            values: [check.label, num(check.demand) + " / " + num(check.limit)],
            verified: check.demand <= check.limit,
          })),
        ),
        ...checks.map((check) =>
          numericVerification(check.label, check.demand, check.limit, "mm"),
        ),
      ];
    }),
  ];
}

export function foundationSoilBlocks(f: Foundation): ReportBlock[] {
  const rows = soilIntervals(f.soilLayers);
  if (!rows.length)
    return [
      text("Aucune couche ou mesure de sondage renseignée dans ce dossier."),
    ];
  const shown = (v: number) => (v > 0 ? num(v) : "—");
  return [
    heading("Modèle géotechnique"),
    text(
      "Profondeurs mesurées depuis le terrain après travaux. Les valeurs du tableau d’essais sont les valeurs représentatives consignées par couche.",
    ),
    table(
      [
        "Couche",
        "Profondeurs (m)",
        "Nature du terrain",
        "Poids volumique (kN/m³)",
      ],
      rows.map((r) => [
        String(r.number),
        num(r.top) + " à " + num(r.bottom),
        r.name || "À renseigner",
        shown(r.weight),
      ]),
    ),
    { kind: "svg", svg: foundationSoilSvg(f.soilLayers, f.embedment, f) },
    heading("Résultats des essais par couche"),
    table(
      [
        "Couche",
        "Référence de l’essai",
        "Pression limite nette (kPa)",
        "Module Ménard (MPa)",
        "Résistance de pointe (kPa)",
      ],
      rows.map((r) => [
        String(r.number),
        r.testRef || "—",
        shown(r.pressure),
        shown(r.modulus),
        shown(r.cone),
      ]),
    ),
    text(
      "Le profil documente le sondage. Les valeurs équivalentes utilisées en portance et en tassement sont celles retenues dans l’interprétation géotechnique, indiquée dans la suite de la note.",
    ),
  ];
}

export function foundationGeotechnicalBlocks(
  f: Foundation,
  strip: boolean,
  c: Calculation,
) {
  f = resolveFoundationActions(f, strip);
  const { geo, settlement } = c;
  const L = strip ? 1 : f.L;
  const u = unit(strip);
  const labels = [
    "ELU fondamental",
    "ELS caractéristique",
    "ELS quasi-permanent",
  ];
  const Bmin = strip ? f.B : Math.min(f.B, L);
  const suitableResistance =
    geo.net > 0 && (f.soilMode === "net" || geo.centered);
  const blocks: ReportBlock[] = [
    heading("Efforts à la base de la fondation"),
    text(
      f.actions
        ? "Les actions permanentes G et d’exploitation Q sont combinées automatiquement. L’enveloppe examine G favorable ou défavorable, Q absent ou défavorable et le poids propre favorable ou défavorable. Les cas ELS comprennent Q présent et absent. Le poids du béton et le remblai uniforme sont ajoutés une seule fois."
        : "Les actions du porteur sont déjà combinées dans cette étude. Le poids du béton et le remblai permanent uniforme sont ajoutés à chaque combinaison.",
    ),
    eq(
      String.raw`A=B L=${n(f.B)}\times${n(L)}=${n(geo.A)}\;\mathrm{${strip ? "m^2/m" : "m^2"}}`,
    ),
    eq(
      String.raw`G_{sem}=25hA=25\times${n(f.h)}\times${n(geo.A)}=${n(25 * f.h * geo.A)}\;${u},\quad G_{remb}=q_{remb}A=${n(f.fill * geo.A)}\;${u}`,
    ),
    eq(
      f.actions
        ? String.raw`V_d=N_d+\gamma_G(G_{sem}+G_{remb}),\quad \gamma_G\in\{1;1.35\}\;\mathrm{(ELU)},\quad 1\;\mathrm{(ELS)}`
        : String.raw`V_d=N_d+\gamma_G(G_{sem}+G_{remb}),\qquad \gamma_G=1.35\;\mathrm{(ELU)},\quad 1\;\mathrm{(ELS)}`,
    ),
    table(
      [
        "Combinaison",
        "N du porteur",
        "Poids ajouté",
        "V à la base",
        "M à la base",
      ],
      geo.rows.map((r, i) => [
        labels[i],
        num(r.N),
        num(r.V - r.N),
        num(r.V),
        num(r.M),
      ]),
    ),
    text(
      strip
        ? "Efforts verticaux en kN/m et moments en kN·m/m."
        : "Efforts verticaux en kN et moments en kN·m.",
    ),
    heading("Excentrement et surface efficace"),
    text(
      "Le signe du moment situe la résultante suivant B. Sa valeur absolue réduit la largeur efficace. L’aire efficace sert à la portance.",
    ),
    eq(String.raw`e_B=M_d/V_d,\qquad A'=L\max(0,B-2|e_B|),\qquad i_e=A'/A`),
    verificationTable(
      [
        "Combinaison",
        "e_B signé (m)",
        "A’ (" + (strip ? "m²/m" : "m²") + ")",
        "i_e",
        "i_e minimal",
      ],
      geo.rows.map((r, i) => ({
        values: [
          labels[i],
          r.signedE === null ? "Indéfini" : num(r.signedE),
          num(r.effective),
          num(r.contact),
          ["1/15", "1/2", "2/3"][i],
        ],
        verified: r.signedE !== null && r.eccentricOK && r.e <= f.B / 3,
      })),
    ),
    text(
      "Au-delà de |eB| = B/3, la note requiert les précautions du §9.5(2), dont l’examen des tolérances d’exécution. La vérification est suspendue dans ce domaine.",
    ),
    heading("Résistance nette du terrain"),
  ];
  if (geo.automatic)
    blocks.unshift(
      heading("Combinaisons automatiques G / Q"),
      text(
        "Chaque source du porteur conserve un coefficient commun pour son effort normal et son moment. Le tableau présente toutes les combinaisons ; les développements suivants détaillent les cas déterminants par état limite.",
      ),
      eq(
        String.raw`N_d=\gamma_G G+\gamma_Q Q,\qquad M_d=\gamma_G M_G+\gamma_Q M_Q`,
      ),
      text(
        "Applications numériques pour le cas ELU entièrement chargé et les ELS avec Q présent. L’enveloppe complète inclut également les cas favorables et l’absence de Q.",
      ),
      eq(
        String.raw`N_{Ed}=1.35\times${n(f.actions!.permanent)}+1.50\times${n(f.actions!.variable)}=${n(f.ultimate)}\;${u}`,
      ),
      eq(
        String.raw`N_{ELS,car}=${n(f.actions!.permanent)}+${n(f.actions!.variable)}=${n(f.service)}\;${u}`,
      ),
      eq(
        String.raw`N_{ELS,QP}=${n(f.actions!.permanent)}+${n(f.actions!.psi2)}\times${n(f.actions!.variable)}=${n(f.sustained)}\;${u}`,
      ),
      verificationTable(
        [
          "Combinaison",
          strip ? "N (kN/m)" : "N (kN)",
          strip ? "V (kN/m)" : "V (kN)",
          strip ? "M (kN·m/m)" : "M (kN·m)",
          strip ? "V ≤ résistance (kN/m)" : "V ≤ résistance (kN)",
          "iₑ",
        ],
        geo.allRows.map((row) => ({
          values: [
            row.label,
            num(row.N),
            num(row.V),
            num(row.M),
            num(row.V) + " ≤ " + num(row.capacity),
            num(row.contact),
          ],
          verified: row.ok,
        })),
      ),
    );
  const limitTitle = blocks.pop()!;
  for (const [i, r] of geo.rows.entries())
    if (r.signedE !== null)
      blocks.push(
        numericVerification(
          `Excentrement · ${labels[i]}`,
          r.minimumContact,
          r.contact,
        ),
      );
  blocks.push(limitTitle);
  if (f.soilReference)
    blocks.push({
      kind: "text",
      text: "Origine des paramètres du sol · " + f.soilReference,
      verbatim: true,
    });
  if (f.soilMode === "net") {
    blocks.push(
      text(
        "qnet est fourni après corrections d’inclinaison et de site, avant les facteurs de résistance. La valeur saisie doit minorer toutes les combinaisons étudiées. L’effet du moment intervient séparément par A’.",
      ),
      eq(String.raw`q_{net}=${n(geo.net)}\;\mathrm{kPa}`),
    );
  } else {
    const pmt = f.soilMode === "pmt",
      factor = pmt ? "k_p" : "k_c",
      equivalent = pmt ? "p^*_{le}" : "q_{ce}";
    blocks.push(
      text(
        pmt
          ? "La pression limite nette équivalente est interprétée entre D et D + hr. Le facteur kp et l’encastrement équivalent proviennent de l’étude de sol."
          : "La résistance de pointe équivalente est interprétée entre D et D + hr. Le facteur kc et l’encastrement équivalent proviennent de l’étude de sol.",
      ),
    );
    if (geo.centered)
      blocks.push(
        eq(
          String.raw`h_r=1.5B_{\min}=1.5\times${n(Bmin)}=${n(1.5 * Bmin)}\;\mathrm{m}`,
        ),
        eq(
          String.raw`D=${n(f.embedment)}\;\mathrm{m},\quad D+h_r=${n(f.embedment + 1.5 * Bmin)}\;\mathrm{m},\quad D_e=${n(f.equivalentEmbedment)}\;\mathrm{m}`,
        ),
        text(
          "D et De sont repris de la saisie. L’interprétation du sondage et le calcul du facteur de portance relèvent de l’étude de sol.",
        ),
        text(
          "Charge verticale centrée sur terrain plat. Les facteurs d’inclinaison et de talus valent 1 dans cette configuration.",
        ),
        eq(
          String.raw`q_{net}=${factor}\,${equivalent}\,i_\beta i_\delta=${n(f.factor)}\times${n(f.equivalent)}\times1\times1=${n(geo.net)}\;\mathrm{kPa}`,
        ),
      );
    else
      blocks.push(
        text(
          "Les paramètres équivalents directs exigent une charge verticale centrée. Fournir qnet corrigé pour cette étude.",
        ),
      );
  }
  blocks.push(
    heading("Vérification de la portance aux ELU et ELS"),
    text(
      "q₀ est la contrainte totale après travaux en l’absence de semelle. Le coefficient de modèle vaut 1,2.",
    ),
    eq(
      String.raw`R_0=Aq_0=${n(geo.A)}\times${n(f.q0)}=${n(geo.A * f.q0)}\;${u}`,
    ),
    eq(
      String.raw`V_d-R_0\le R_{v;d},\qquad R_{v;d}=\frac{A' q_{net}}{\gamma_{R;v}\,\gamma_{R;d;v}}`,
    ),
  );
  if (suitableResistance && geo.rows.every((r) => r.V > 0)) {
    blocks.push(
      ...geo.rows.map((r, i) =>
        eq(
          String.raw`R_{v;d,${["ELU", "car", "QP"][i]}}=\frac{${n(r.effective)}\times${n(geo.net)}}{${n(r.resistance)}\times1.2}=${n(r.Rv)}\;${u}`,
        ),
      ),
    );
    blocks.push(
      ...geo.rows.map((r, i) =>
        numericVerification(
          `Portance · ${labels[i]}`,
          r.V - r.R0,
          r.Rv,
          strip ? "kN/m" : "kN",
        ),
      ),
      verificationTable(
        ["Combinaison", "γ_{R,v}", "V_d − R₀", "R_{v,d}"],
        geo.rows.map((r, i) => ({
          values: [labels[i], num(r.resistance), num(r.V - r.R0), num(r.Rv)],
          verified: r.V - r.R0 <= r.Rv,
        })),
      ),
    );
  } else
    blocks.push(
      text(
        "Données de résistance ou de charge incomplètes pour conclure sur la portance.",
      ),
    );
  blocks.push(
    heading("Vérification du glissement à l’ELU"),
    text("Conditions drainées. Butée et cohésion négligées."),
  );
  if (f.H > 0) {
    const usable =
      f.favorable > 0 && f.favorable <= geo.rows[0].V && f.delta > 0;
    blocks.push(
      eq(
        String.raw`R_{h;d}=\frac{V_{fav}\tan\delta}{\gamma_{R;h}\gamma_{R;d;h}}=\frac{${n(f.favorable)}\tan(${n(f.delta)}^\circ)}{1.1\times1.1}=${n(geo.friction)}\;${u}`,
      ),
      usable
        ? numericVerification(
            "Glissement ELU",
            f.H,
            geo.friction,
            strip ? "kN/m" : "kN",
          )
        : eq(String.raw`H_d=${n(f.H)}\;${u}`),
      verificationTable(
        ["Contrôle", "Effort horizontal", "Résistance au glissement"],
        [
          {
            values: [
              "Glissement drainé à l’ELU",
              num(f.H) + " " + (strip ? "kN/m" : "kN"),
              usable
                ? num(geo.friction) + " " + (strip ? "kN/m" : "kN")
                : "Données à corriger",
            ],
            verified: usable && f.H <= geo.friction,
          },
        ],
      ),
      text(
        !usable
          ? "Effort vertical favorable concomitant ou angle d’interface à corriger."
          : f.H <= geo.friction
            ? "Glissement vérifié pour la combinaison saisie."
            : "Glissement non vérifié pour la combinaison saisie.",
      ),
    );
  } else
    blocks.push(
      eq(String.raw`H_d=0\;${u}`),
      text(
        "Aucune sollicitation horizontale dans la combinaison saisie. La résistance au glissement n’est pas mobilisée.",
      ),
    );
  blocks.push(heading("Tassement final à l’ELS quasi-permanent"));
  if (settlement) {
    const length = strip ? f.run : f.L;
    const small = Math.min(f.B, length);
    blocks.push(
      text(
        "Ec et Ed sont les modules pressiométriques équivalents fournis pour la zone volumique (B/2) et la zone déviatorique (8B).",
      ),
      eq(
        String.raw`q'=V_{QP}/A=${n(geo.rows[2].V)}/${n(geo.A)}=${n(settlement.q)}\;\mathrm{kPa},\qquad \Delta q=q'-\sigma'_{v0}=${n(settlement.q)}-${n(f.initial)}=${n(settlement.q - f.initial)}\;\mathrm{kPa}`,
      ),
      eq(
        String.raw`L_{\max}/B_{\min}=${n(Math.max(f.B, length))}/${n(small)}=\,${n(Math.max(f.B, length) / small)},\quad \lambda_c=${n(settlement.lc)},\quad \lambda_d=${n(settlement.ld)}`,
      ),
      eq(
        String.raw`s_c=\frac{\alpha\Delta q\lambda_c B}{9E_c}=\frac{${n(f.alpha)}\times${n(settlement.q - f.initial)}\times${n(settlement.lc)}\times${n(small)}}{9\times${n(f.Ec)}}=${n(settlement.sc)}\;\mathrm{mm}`,
      ),
      eq(
        String.raw`s_d=\frac{2\Delta q B_0}{9E_d}\left(\frac{\lambda_d B}{B_0}\right)^\alpha=\frac{2\times${n(settlement.q - f.initial)}\times0.6}{9\times${n(f.Ed)}}\left(\frac{${n(settlement.ld)}\times${n(small)}}{0.6}\right)^{${n(f.alpha)}}=${n(settlement.sd)}\;\mathrm{mm}`,
      ),
      eq(
        String.raw`s_f=s_c+s_d=${n(settlement.total)}\;\mathrm{mm},\qquad s_{lim}=${n(f.allowable)}\;\mathrm{mm}`,
      ),
      ...(f.allowable > 0
        ? [
            numericVerification(
              "Tassement final",
              settlement.total,
              f.allowable,
              "mm",
            ),
          ]
        : []),
      verificationTable(
        ["Contrôle", "Tassement estimé", "Limite du projet"],
        [
          {
            values: [
              "Tassement final",
              num(settlement.total) + " mm",
              f.allowable > 0 ? num(f.allowable) + " mm" : "À renseigner",
            ],
            verified: f.allowable > 0 && settlement.total <= f.allowable,
          },
        ],
      ),
      text(
        !f.allowable
          ? "Tassement admissible du projet à renseigner."
          : settlement.total <= f.allowable
            ? "Tassement final inférieur à la limite saisie."
            : "Tassement final supérieur à la limite saisie.",
      ),
    );
  } else
    blocks.push(
      !f.settlement && f.settlementReference
        ? {
            kind: "text",
            text:
              "Conclusion favorable issue de la justification externe · " +
              f.settlementReference,
            verbatim: true,
          }
        : text("Tassement final à justifier avant le dimensionnement BA."),
    );
  blocks.push(
    heading("Stabilité, déplacements différentiels et décision"),
    table(
      ["Contrôle du site et de l’ouvrage", "Justification externe déclarée"],
      [
        [
          "Stabilité générale et autres états limites applicables",
          f.stabilityReference || "À justifier",
        ],
        [
          "Tassements différentiels et rotations",
          f.differentialReference || "À justifier",
        ],
      ],
    ),
    text(
      "Les références externes désignent des conclusions favorables ou des cas motivés comme non applicables. Elles doivent couvrir la géométrie, les actions et les combinaisons de l’étude.",
    ),
    text(
      c.geotechnicalOK
        ? "Passage au BA. Les contrôles intégrés et les justifications externes renseignées couvrent les données étudiées."
        : "BA suspendu. La vérification géotechnique doit être complétée.",
    ),
    ...c.geotechnicalIssues.map(text),
  );
  return blocks;
}
