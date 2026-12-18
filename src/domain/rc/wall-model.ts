import { preliminarySchema } from "../preliminary";
import { z } from "zod";
const materials = z.object({
  fck: z.number().min(12).max(50),
  fyk: z.number().min(400).max(600),
});
const detailing = z.object({
  cnom_mm: z.number().min(15).max(100),
  coverDev_mm: z.number().min(0).max(15).default(10),
  dg_mm: z.number().min(5).max(63),
  diameters_mm: z.array(z.number().int().min(8).max(32)).min(1),
  horizontalPhi_mm: z.number().int().min(6).max(16),
  linkPhi_mm: z.number().int().min(6).max(12),
});
const documentation = z
  .object({
    cminDur_mm: z.number().nonnegative().nullable().optional(),
    fireRating: z.string().optional(),
  })
  .optional();
export const wallStiffenerSchema = z.object({
  position_m: z.number().nonnegative().max(100),
  length_m: z.number().positive().max(30),
  thickness_m: z.number().min(0.1).max(2),
  height_m: z.number().positive().max(30),
  side: z.enum(["both", "A", "B"]),
  openings: z.boolean(),
  connectionConfirmed: z.boolean(),
  restraintConfirmed: z.boolean(),
});
export type WallStiffener = z.infer<typeof wallStiffenerSchema>;
export const rcWallSchema = z.object({
  preliminary: preliminarySchema.optional(),
  kind: z.literal("rc-wall"),
  geometry: z.object({
    length_m: z.number().positive().max(100),
    thickness_m: z.number().min(0.1).max(2),
    height_m: z.number().positive().max(30),
    support: z.enum(["cantilever", "two", "three", "four"]),
    returnsConfirmed: z.boolean(),
    openings: z.boolean(),
    secondOrder: z.enum(["courbure", "rigidite"]),
    phi_ef: z.number().min(0).max(10),
    stiffeners: z.array(wallStiffenerSchema).max(12).optional(),
    stiffenerLoadsConfirmed: z.boolean().optional(),
    stiffenerMomentReference: z.enum(["wall", "section"]).optional(),
  }),
  materials,
  loads: z.object({
    NEd_kN: z.number().min(-1e5).max(1e6),
    MEd_in_kNm: z.number().min(-1e6).max(1e6),
    MEd_out_kNm: z.number().min(-1e6).max(1e6),
    VEd_kN: z.number().min(-1e6).max(1e6),
  }),
  detailing,
  documentation,
});
export const tieRoles = {
  CH: "Chaînage horizontal",
  CV: "Chaînage vertical constructif",
  RH: "Renfort horizontal",
  RV: "Renfort vertical de baie",
  RH1: "Renfort supérieur de baie",
  AT: "Attentes de plancher",
  AV: "Liaison verticale de façade",
  AH: "Liaison horizontale de façade",
  structural: "Tirant de robustesse calculé",
} as const;
export const rcTieSchema = z.object({
  kind: z.literal("rc-tie"),
  role: z.enum(
    Object.keys(tieRoles) as [
      keyof typeof tieRoles,
      ...(keyof typeof tieRoles)[],
    ],
  ),
  geometry: z.object({
    length_m: z.number().positive().max(100),
    b_m: z.number().min(0.1).max(2),
    h_m: z.number().min(0.1).max(2),
    influence_m: z.number().positive().max(10),
    continuityConfirmed: z.boolean(),
  }),
  materials,
  loads: z.object({ NEd_kN: z.number().nonnegative().max(1e5) }),
  detailing,
  documentation,
});
export type RCWallModel = z.infer<typeof rcWallSchema>;
export type RCTieModel = z.infer<typeof rcTieSchema>;
export type WallStudyModel = RCWallModel | RCTieModel;
export const wallStudySchema = z.union([rcWallSchema, rcTieSchema]);
export const isWallStudy = (m: unknown): m is WallStudyModel =>
  !!m &&
  typeof m === "object" &&
  ["rc-wall", "rc-tie"].includes((m as { kind?: string }).kind ?? "");
const defaultDetail = () => ({
  cnom_mm: 30,
  coverDev_mm: 10,
  dg_mm: 20,
  diameters_mm: [8, 10, 12, 14, 16, 20, 25],
  horizontalPhi_mm: 8,
  linkPhi_mm: 6,
});
export const rcWallDefaults = (fck = 25): RCWallModel => ({
  kind: "rc-wall",
  geometry: {
    length_m: 4,
    thickness_m: 0.2,
    height_m: 3,
    support: "two",
    returnsConfirmed: false,
    openings: false,
    secondOrder: "courbure",
    phi_ef: 1.5,
  },
  materials: { fck, fyk: 500 },
  loads: { NEd_kN: 1500, MEd_in_kNm: 150, MEd_out_kNm: 10, VEd_kN: 40 },
  detailing: defaultDetail(),
});
export const rcTieDefaults = (fck = 25): RCTieModel => ({
  kind: "rc-tie",
  role: "CH",
  geometry: {
    length_m: 4,
    b_m: 0.2,
    h_m: 0.2,
    influence_m: 1,
    continuityConfirmed: false,
  },
  materials: { fck, fyk: 500 },
  loads: { NEd_kN: 0 },
  detailing: defaultDetail(),
});
