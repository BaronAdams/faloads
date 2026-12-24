import { z } from "zod";
export const exposureClasses = [
  "X0",
  "XC1",
  "XC2",
  "XC3",
  "XC4",
  "XD1",
  "XD2",
  "XD3",
  "XS1",
  "XS2",
  "XS3",
  "XF1",
  "XF2",
  "XF3",
  "XF4",
  "XA1",
  "XA2",
  "XA3",
] as const;
const text = z.string().max(160);
export const titleBlockSchema = z.object({
  organization: text.optional(),
  projectTitle: text.optional(),
  projectReference: text.optional(),
  drawnBy: text.optional(),
  checkedBy: text.optional(),
  revision: z.string().max(20).optional(),
  date: z.string().max(40).optional(),
  sheets: z
    .record(
      z.string().max(80),
      z.object({ number: z.string().max(40), title: text }),
    )
    .optional(),
});
export const documentationSchema = z.object({
  reference: text.optional(),
  level: text.optional(),
  grid: text.optional(),
  location: text.optional(),
  nationalAnnex: text.optional(),
  structuralClass: z.enum(["", "S1", "S2", "S3", "S4", "S5", "S6"]).optional(),
  exposure: text.optional(),
  cminDur_mm: z.number().finite().min(0).max(150).optional(),
  fireRating: z
    .enum(["", "R30", "R60", "R90", "R120", "R180", "R240"])
    .optional(),
  titleBlock: titleBlockSchema.optional(),
});
export type RCDocumentation = z.infer<typeof documentationSchema>;
export type TitleBlockData = z.infer<typeof titleBlockSchema>;
