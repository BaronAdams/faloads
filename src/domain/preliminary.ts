import { z } from "zod";
export * from "../../.agents/skills/ec2-predimensionnement/scripts/preliminary";
/** Proposed dimensions are rounded to at least 1 cm before this unit boundary. */
export const preliminaryCentimetres = (metres: number) =>
  Math.round(metres * 100);
export const preliminarySchema = z.object({
  enabled: z.boolean(),
  position: z.enum(["isolated", "edge", "interior"]).optional(),
  directions: z.union([z.literal(1), z.literal(2)]).optional(),
});
export type PreliminarySettings = z.infer<typeof preliminarySchema>;
export type PreliminaryFeedback = { text: string; error?: string };
