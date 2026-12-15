import { z } from "zod";
import { soilLayerSchema } from "./foundation-soil";
import { menard } from "../../.agents/skills/ec7-semelle/scripts/geo";
import { steel } from "../../.agents/skills/ec2-semelle/scripts/steel";

import {
  foundationBearing,
  resolveFoundationActions,
} from "./foundation-actions";

const load = z.number().min(0).max(1e7),
  size = z.number().min(0.1).max(50);
const moment = z.number().min(-1e7).max(1e7);
const reference = z.string().trim().max(400).default("");
export const foundationSchema = z.object({
  actions: z
    .object({
      permanent: load,
      variable: load,
      psi2: z.number().min(0).max(1),
      momentG: moment,
      momentQ: moment,
      horizontalG: load,
      horizontalQ: load,
    })
    .optional(),
  casting: z.enum(["blinding", "soil"]).default("blinding"),
  settlement: z.boolean(),
  soilReference: reference,
  soilLayers: z.array(soilLayerSchema).max(16).default([]),
  settlementReference: reference,
  stabilityReference: reference,
  differentialReference: reference,
  Ec: load,
  Ed: load,
  alpha: z.number().min(0).max(1),
  initial: load,
  allowable: load,
  run: z.number().min(0.1).max(10000),
  B: size,
  L: size,
  b: size,
  l: size,
  h: size,
  soilMode: z.enum(["net", "pmt", "cpt"]),
  net: load,
  equivalent: load,
  factor: z.number().min(0).max(10),
  q0: load,
  fill: load,
  embedment: z.number().min(0).max(50).default(0),
  equivalentEmbedment: z.number().min(0).max(50).default(0),
  ultimate: load,
  service: load,
  sustained: load,
  mu: moment,
  ms: moment,
  mq: moment,
  H: load,
  favorable: load,
  delta: z.number().min(0).max(55),
  cover: z.number().min(10).max(200),
  phi: z.number().min(8).max(32),
  aggregate: z.number().min(4).max(63),
});
export type Foundation = z.infer<typeof foundationSchema>;
export const foundationDefaults = (): Foundation => ({
  casting: "blinding",
  settlement: false,
  soilReference: "",
  soilLayers: [],
  settlementReference: "",
  stabilityReference: "",
  differentialReference: "",
  Ec: 0,
  Ed: 0,
  alpha: 0,
  initial: 0,
  allowable: 0,
  run: 10,
  B: 2,
  L: 2,
  b: 0.35,
  l: 0.35,
  h: 0.4,
  soilMode: "net",
  net: 0,
  equivalent: 0,
  factor: 0,
  q0: 0,
  fill: 0,
  embedment: 0,
  equivalentEmbedment: 0,
  ultimate: 700,
  service: 500,
  sustained: 400,
  mu: 0,
  ms: 0,
  mq: 0,
  H: 0,
  favorable: 0,
  delta: 0,
  cover: 50,
  phi: 12,
  aggregate: 20,
});
export const scope =
  "Le calcul géotechnique intégré suppose une base horizontale hors nappe. Les références externes sont déclarées par l’utilisateur pour la géométrie et les actions étudiées. En BA, confirmer la rigidité, les attentes, la fissuration, la durabilité et les dispositions d’exécution.";
export function design(f: Foundation, strip: boolean, concrete: string) {
  const parsed = foundationSchema.safeParse(f);
  if (!parsed.success)
    throw new Error("Données de fondation invalides ou non finies.");
  f = resolveFoundationActions(parsed.data, strip);
  if (!["C20/25", "C25/30", "C30/37", "C35/45"].includes(concrete))
    throw new Error("Classe de béton non prise en charge.");
  const { B, h, b, l, cover, phi, aggregate, ultimate } = f,
    L = strip ? 1 : f.L;
  const geo = foundationBearing(f, strip);
  const issues = geo.net ? [...geo.errors] : [];
  if (!geo.net)
    issues.unshift(
      "Renseigner la résistance nette ou les paramètres de l’essai.",
    );
  if (!ultimate || (!f.actions && (!f.service || !f.sustained)))
    issues.push(
      f.actions
        ? "Renseigner une charge permanente G ou une charge d’exploitation Q strictement positive."
        : "Les trois efforts de compression doivent être positifs.",
    );
  if (b >= B || (!strip && l >= L))
    issues.push("Le support doit être plus petit que la semelle.");
  const settlement =
    f.settlement && geo.centered && (!strip || f.run >= B)
      ? menard(
          B,
          strip ? f.run : L,
          geo.rows[2].V / geo.A,
          f.initial,
          f.Ec,
          f.Ed,
          f.alpha,
        )
      : null;
  if (f.settlement) {
    if (!settlement || !f.allowable)
      issues.push(
        "Tassement non vérifiable. Contrôler le centrage, la longueur, les modules, α, le seuil et la surcharge positive.",
      );
    else if (settlement.total > f.allowable)
      issues.push("Tassement estimé supérieur au seuil du projet.");
  }
  if (!f.settlement && !f.settlementReference)
    issues.push(
      "Tassement total à vérifier. Calculer par Ménard ou renseigner une justification externe favorable.",
    );
  if (!f.stabilityReference)
    issues.push(
      "Stabilité générale et autres états limites du site à justifier dans l’étude géotechnique.",
    );
  if (!f.differentialReference)
    issues.push(
      "Tassements différentiels et rotations à justifier dans l’étude géotechnique.",
    );
  const geotechnicalIssues = [...issues];
  const geotechnicalOK = geotechnicalIssues.length === 0;
  issues.length = 0;
  if (!geo.centered)
    issues.push(
      "BA suspendu. Le calcul des nappes exige des charges verticales centrées.",
    );
  if (![8, 10, 12, 14, 16, 20, 25, 32].includes(phi))
    issues.push("Choisir un diamètre HA usuel de 8 à 32 mm.");
  if (Math.min(B, L, h) * 1000 <= 2 * cover + 2 * phi)
    issues.push(
      "Augmenter les dimensions pour loger les nappes et l’enrobage.",
    );
  const minimumCover = f.casting === "soil" ? 75 : 40;
  if (cover < minimumCover)
    issues.push(
      "Enrobage insuffisant pour le support de coulage choisi (minimum " +
        minimumCover +
        " mm, durabilité à confirmer).",
    );
  const rc =
    !geotechnicalOK || issues.length
      ? undefined
      : steel(
          B,
          L,
          h,
          b,
          l,
          strip,
          ultimate,
          Number(concrete.slice(1, 3)),
          cover,
          phi,
          aggregate,
        );
  for (const a of rc?.axes ?? []) {
    if (a.flexionRatio > 1)
      issues.push(
        "Sens " +
          a.label +
          " : la compression du béton ne permet pas de retenir z = 0,9d. Revoir la section.",
      );
    if (a.provided > a.maxSteel)
      issues.push(
        "Sens " +
          a.label +
          " : taux maximal d’armatures dépassé (4 % hors recouvrement).",
      );
    if (!a.anchorageOK)
      issues.push(
        "Sens " +
          a.label +
          (a.hook
            ? " : ancrage droit insuffisant et aucun crochet à 90° ne satisfait les contrôles. Revoir la géométrie ou les armatures."
            : " : ancrage droit insuffisant. Justifier les crochets avec le ferraillage longitudinal de la filante."),
      );
    if (!a.fits)
      issues.push(
        "Sens " +
          a.label +
          " : espacement libre insuffisant. Revoir le diamètre ou la section.",
      );
    if (a.shear > a.limit)
      issues.push(
        "Sens " + a.label + " : cisaillement excessif. Revoir la hauteur.",
      );
  }
  const p = rc?.punch;
  if (p) {
    if (!p.complete)
      issues.push(
        "Contours coupés par un bord avant 2d. Compléter le contrôle de poinçonnement.",
      );
    if (p.stress > p.limit || p.face > p.max)
      issues.push("Poinçonnement excessif. Revoir la hauteur ou le support.");
  }
  return {
    geo,
    rc,
    issues: [...geotechnicalIssues, ...issues],
    baIssues: issues,
    geotechnicalIssues,
    geotechnicalOK,
    settlement,
  };
}
export const num = (v: number) =>
  Number.isFinite(v)
    ? v.toLocaleString("fr-FR", { maximumFractionDigits: 3 })
    : "—";
export function foundationRows(
  f: Foundation,
  strip: boolean,
  concrete: string,
) {
  f = resolveFoundationActions(f, strip);
  const {
      geo,
      rc,
      issues,
      baIssues,
      geotechnicalIssues,
      geotechnicalOK,
      settlement,
    } = design(f, strip, concrete),
    unit = strip ? "kN/m" : "kN",
    p = rc?.punch;
  const ground: string[][] = [
    ["qnet", num(geo.net) + " kPa"],
    ["Aire de base", num(geo.A) + (strip ? " m²/m" : " m²")],
  ];
  const valid =
    geo.net > 0 &&
    f.ultimate > 0 &&
    (!!f.actions || (f.service > 0 && f.sustained > 0)) &&
    f.b < f.B &&
    (strip || f.l < f.L) &&
    (geo.centered || f.soilMode === "net");
  if (valid && geo.width !== null)
    ground.push(["B minimal en portance · L fixé", num(geo.width) + " m"]);
  if (valid)
    for (const r of geo.rows) {
      ground.push(
        [r.label, r.ok ? "Vérifiée" : "Non vérifiée"],
        ["V / (R₀ + Rv,d)", num(r.V) + " / " + num(r.capacity) + " " + unit],
        [
          "Excentricité · aire efficace",
          num(r.signedE ?? Infinity) +
            " m · " +
            num(r.effective) +
            (strip ? " m²/m" : " m²"),
        ],
      );
      ground.push([
        "A’/A · seuil d’excentrement",
        num(r.contact) + " / " + num(r.minimumContact),
      ]);
    }
  if (f.H)
    ground.push([
      "Glissement · H / Rh,d",
      num(f.H) + " / " + num(geo.friction) + " " + unit,
    ]);
  if (settlement)
    ground.push(
      ["Pression QP", num(settlement.q) + " kPa"],
      ["λc · λd", num(settlement.lc) + " · " + num(settlement.ld)],
      [
        "Tassements sc · sd",
        num(settlement.sc) + " · " + num(settlement.sd) + " mm",
      ],
      [
        "Total / seuil",
        num(settlement.total) + " / " + num(f.allowable) + " mm",
      ],
    );
  else
    ground.push([
      "Tassement",
      f.settlement
        ? "Non calculable"
        : f.settlementReference
          ? "Justification externe renseignée"
          : "À vérifier",
    ]);
  ground.push(
    [
      "Stabilité et autres états limites",
      f.stabilityReference ? "Justification externe renseignée" : "À justifier",
    ],
    [
      "Déplacements différentiels et rotations",
      f.differentialReference
        ? "Justification externe renseignée"
        : "À justifier",
    ],
  );
  if (valid && !f.H) ground.push(["Glissement", "H nul"]);
  const bars: string[][] = [],
    checks: string[][] = [];
  for (const a of rc?.axes ?? []) {
    const u = strip ? " cm²/m" : " cm²";
    bars.push(
      [
        "Sens " + a.label + (strip ? " · par mètre" : ""),
        a.count + " HA " + f.phi + " · " + num(100 * a.spacing) + " cm",
      ],
      [
        "Ancrage droit · requis / disponible",
        num(a.anchorage) + " / " + num(a.available) + " m",
      ],
      [
        "Disposition aux extrémités",
        a.straightAnchorageOK
          ? "Barres droites · crochets non requis"
          : a.hook?.verified
            ? "Deux crochets à 90° · mandrin Ø " +
              num(a.hook.mandrel) +
              " mm · retour " +
              num(a.hook.tail) +
              " mm"
            : "Crochets requis selon le critère retenu · ancrage à justifier",
      ],
      [
        "Contrainte acier / adhérence",
        num(a.sigma) + " / " + num(a.fbd) + " MPa",
      ],
      ["d · z", num(a.d) + " · " + num(0.9 * a.d) + " m"],
      ["Traction", num(a.force) + " " + unit],
      ["As calculé · minimum", num(a.demand) + " · " + num(a.minimum) + u],
      [a.fits ? "As proposé" : "As non logeable", num(a.provided) + u],
    );
    const state = (ok: boolean) => (ok ? "Vérifié" : "Non vérifié");
    checks.push(
      [
        "Flexion " + a.label + " · rapport / limite",
        num(a.flexionRatio) + " / 1",
        state(a.flexionRatio <= 1),
      ],
      [
        "Armatures " + a.label + " · requis / proposé",
        num(Math.max(a.demand, a.minimum)) + " / " + num(a.provided) + u,
        state(a.provided >= Math.max(a.demand, a.minimum)),
      ],
      [
        "Armatures " + a.label + " / maximum hors recouvrement",
        num(a.provided) + " / " + num(a.maxSteel) + u,
        state(a.provided <= a.maxSteel),
      ],
      [
        "Espacement libre " + a.label + " · minimum / réel",
        num(Math.max(20, f.phi, f.aggregate + 5)) +
          " / " +
          num(a.spacing * 1000 - f.phi) +
          " mm",
        state(a.fits),
      ],
      [
        "Ancrage droit " + a.label + " · requis / disponible",
        num(a.anchorage) + " / " + num(a.available) + " m",
        state(a.straightAnchorageOK),
      ],
      ...(a.hook
        ? [
            [
              "Crochets à 90° · sens " + a.label,
              num(a.hook.required) + " / " + num(a.hook.developed) + " mm",
              state(a.hook.verified),
            ],
          ]
        : []),
      [
        "Cisaillement " + a.label + " à d · sollicitation / limite",
        num(a.shear) + " / " + num(a.limit) + " MPa",
        state(a.anchorageOK && a.shear <= a.limit),
      ],
    );
  }
  if (rc && strip)
    bars.push([
      "Chaînage B500 sous voile · minimum indicatif",
      "Minimum indicatif 1,6 cm²",
    ]);
  if (p)
    checks.push(
      [
        "Au nu · sollicitation / limite",
        num(p.face) + " / " + num(p.max) + " MPa",
        p.face <= p.max ? "Vérifié" : "Non vérifié",
      ],
      [
        "Contour intérieur à " + num(p.r) + " m du nu",
        num(p.stress) + " / " + num(p.limit) + " MPa",
        p.complete &&
        p.stress <= p.limit &&
        rc!.axes.every((a) => a.anchorageOK)
          ? "Vérifié"
          : "Non vérifié",
      ],
    );
  return {
    calculation: {
      geo,
      rc,
      settlement,
      geotechnicalOK,
      geotechnicalIssues,
      baIssues,
    },
    ground,
    bars,
    checks,
    issues,
    width: valid && geo.centered ? geo.width : null,
  };
}
