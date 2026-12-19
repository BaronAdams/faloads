import { preliminarySchema } from "../preliminary";
import { z } from "zod";
import { soilLayerSchema } from "../foundation-soil";
import { titleBlockSchema } from "../rc/documentation";

export const retainingTypes = {
  gravity: "Mur poids en BA",
  t: "Mur en T renversé",
  l: "Mur en L",
  counterfort: "Mur avec contreforts",
} as const;
const size = z.number().finite().min(0.1).max(30);
const force = z.number().finite().min(0).max(1e5);
const reference = z.string().trim().max(1000);
export const retainingSchema = z
  .object({
    kind: z.literal("rc-retaining"),
    preliminary: preliminarySchema.optional(),
    plan: z
      .object({
        plotLength: z.number().finite().min(1).max(1000).optional(),
        stockLength: z.number().finite().min(6).max(24).optional(),
        exposure: z
          .enum([
            "XC2",
            "XC3",
            "XC4",
            "XD1",
            "XD2",
            "XD3",
            "XS1",
            "XS2",
            "XS3",
            "XA1",
            "XA2",
            "XA3",
          ])
          .optional(),
        coverConfirmed: z.boolean().optional(),
        phase: z.enum(["PRO", "DCE", "EXE"]).optional(),
        titleBlock: titleBlockSchema
          .extend({
            client: z.string().max(160).optional(),
            architect: z.string().max(160).optional(),
            designer: z.string().max(160).optional(),
            drawnVisa: z.string().max(40).optional(),
            designVisa: z.string().max(40).optional(),
            checkedVisa: z.string().max(40).optional(),
            number: z.string().max(40).optional(),
          })
          .optional(),
      })
      .optional(),
    geometry: z.object({
      type: z.enum(["gravity", "t", "l", "counterfort"]),
      height: size,
      stem: size,
      top: size,
      toe: z.number().finite().min(0).max(20),
      heel: z.number().finite().min(0).max(20),
      base: size,
      depth: z.number().finite().min(0).max(20),
      length: z.number().finite().min(1).max(1000),
      spacing: z.number().finite().min(0.5).max(10),
      rib: size,
    }),
    soil: z.object({
      gamma: z.number().finite().min(10).max(30),
      phi: z.number().finite().min(15).max(45),
      slope: z.number().finite().min(0).max(40),
      delta: z.number().finite().min(0).max(45),
      net: force,
      q0: force,
      bearingMethod: z.enum(["insitu", "drained"]),
      soilReference: reference,
      stabilityReference: reference,
      displacementReference: reference,
      settlementReference: reference,
      water: z.boolean(),
      layers: z.array(soilLayerSchema).max(16),
      settlement: z.boolean(),
      initial: force,
      Ec: force,
      Ed: force,
      alpha: z.number().finite().min(0).max(1),
      allowable: force,
    }),
    loads: z.object({
      permanent: force,
      variable: force,
      psi2: z.number().finite().min(0).max(1),
    }),
    materials: z.object({
      fck: z.union([
        z.literal(20),
        z.literal(25),
        z.literal(30),
        z.literal(35),
      ]),
      fyk: z.literal(500),
    }),
    detailing: z.object({
      cover: z.number().finite().min(40).max(150).default(50),
      coverStem: z.number().finite().min(40).max(150).optional(),
      coverBase: z.number().finite().min(40).max(150).optional(),
      phi: z.union([8, 10, 12, 14, 16, 20, 25, 32].map((v) => z.literal(v))),
      aggregate: z.number().finite().min(4).max(63),
    }),
  })
  .superRefine((m, ctx) => {
    const g = m.geometry,
      s = m.soil;
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: "custom", message, path });
    if (m.plan?.plotLength && m.plan.plotLength > g.length)
      issue("La longueur du plot ne peut dépasser celle du mur.", [
        "plan",
        "plotLength",
      ]);
    if (s.slope >= s.phi)
      issue("La pente β doit rester strictement inférieure à φ′.", [
        "soil",
        "slope",
      ]);
    if (s.delta > s.phi)
      issue("Le frottement de base δa ne peut dépasser φ′ dans ce modèle.", [
        "soil",
        "delta",
      ]);
    if (g.top > g.stem)
      issue("L’épaisseur en tête ne peut dépasser celle en pied.", [
        "geometry",
        "top",
      ]);
    if (g.depth < g.base || g.depth > g.base + g.height)
      issue(
        "L’encastrement doit être compris entre l’épaisseur de semelle et la hauteur totale.",
        ["geometry", "depth"],
      );
    if (g.length < g.toe + g.stem + g.heel)
      issue(
        "La longueur du mur doit être au moins égale à la largeur de sa semelle.",
        ["geometry", "length"],
      );
    if (g.toe + g.heel <= 0)
      issue("La semelle doit comporter un patin ou un talon.", [
        "geometry",
        "heel",
      ]);
    if (g.type === "l" && g.toe !== 0)
      issue("Le mur en L ne comporte pas de patin.", ["geometry", "toe"]);
    if (g.type !== "gravity" && g.top !== g.stem)
      issue("Ce type utilise un voile d’épaisseur constante.", [
        "geometry",
        "top",
      ]);
    if (g.type === "counterfort" && (g.heel <= 0 || g.rib >= g.spacing))
      issue("Prévoir un talon et un contrefort moins épais que son entraxe.", [
        "geometry",
        "rib",
      ]);
  });
export type RetainingModel = z.infer<typeof retainingSchema>;
export function isRetainingModel(m: unknown): m is RetainingModel {
  return (
    typeof m === "object" &&
    m !== null &&
    "kind" in m &&
    m.kind === "rc-retaining"
  );
}
export function retainingDefaults(fck = 25): RetainingModel {
  return {
    kind: "rc-retaining",
    geometry: {
      type: "t",
      height: 3,
      stem: 0.35,
      top: 0.35,
      toe: 0.8,
      heel: 2.05,
      base: 0.45,
      depth: 0.45,
      length: 12,
      spacing: 2.5,
      rib: 0.3,
    },
    soil: {
      gamma: 18,
      phi: 32,
      slope: 0,
      delta: 28,
      net: 0,
      q0: 8.1,
      bearingMethod: "insitu",
      soilReference: "",
      stabilityReference: "",
      displacementReference: "",
      settlementReference: "",
      water: false,
      layers: [],
      settlement: false,
      initial: 8.1,
      Ec: 0,
      Ed: 0,
      alpha: 0.5,
      allowable: 10,
    },
    loads: { permanent: 0, variable: 10, psi2: 0.3 },
    materials: {
      fck: [20, 25, 30, 35].includes(fck)
        ? (fck as RetainingModel["materials"]["fck"])
        : 25,
      fyk: 500,
    },
    detailing: { cover: 50, phi: 12, aggregate: 20 },
  };
}
