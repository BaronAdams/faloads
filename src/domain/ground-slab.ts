import { z } from "zod";
export const groundSlabSchema = z.object({
  kind: z.literal("ground-slab"),
  usage: z.enum(["house", "other", "industrial"]),
  length: z.number().positive().max(1000),
  width: z.number().positive().max(1000),
  thicknessCm: z.number().min(5).max(100),
  density: z.number().min(10).max(40),
  permanent: z.number().nonnegative().max(1000),
  live: z.number().nonnegative().max(1000),
  pointLoad: z.number().nonnegative().max(1e6),
  concrete: z.enum(["C20/25", "C25/30", "C30/37", "C35/45"]),
});
export type GroundSlab = z.infer<typeof groundSlabSchema>;
export const groundSlabDefaults = (): GroundSlab => ({
  kind: "ground-slab",
  usage: "house",
  length: 6,
  width: 5,
  thicknessCm: 12,
  density: 25,
  permanent: 1,
  live: 1.5,
  pointLoad: 0,
  concrete: "C25/30",
});
export const groundSlabUsage = {
  house: "Maison individuelle",
  other: "Autres locaux",
  industrial: "Local industriel",
};
/** Initial scope only: nominal thickness screen, uniform actions and quantities.
 * The minimum is not a slab/soil or punching resistance calculation. */
export function groundSlabResults(value: GroundSlab) {
  const m = groundSlabSchema.parse(value);
  const minimumCm =
    m.usage === "industrial" || m.live > 10 || m.pointLoad > 10
      ? 15
      : m.usage === "house"
        ? 12
        : 13;
  const area = m.length * m.width,
    volume = (area * m.thicknessCm) / 100;
  const selfWeight = (m.density * m.thicknessCm) / 100;
  const G = selfWeight + m.permanent;
  return {
    area,
    volume,
    selfWeight,
    G,
    els: G + m.live,
    elu: 1.35 * G + 1.5 * m.live,
    minimumCm,
    thicknessOk: m.thicknessCm >= minimumCm,
  };
}
export const groundSlabLimits =
  "Pré-étude de dallage sur terre-plein : charges uniformes et quantités. Le minimum nominal ne dimensionne pas le dallage. L’étude géotechnique, les tassements, la flexion sur support déformable, les charges concentrées/roulantes, les joints et le ferraillage restent à justifier selon NF DTU 13.3. Le dallage ne porte pas entre les fondations et n’est pas un radier.";
export function groundSlabDrawing(m: GroundSlab) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280"><rect width="480" height="280" fill="#f7f9fc"/><rect x="44" y="164" width="392" height="49" fill="#e9dfcf" stroke="#81735e"/><path d="M44 192h392M65 213l20-20m35 20 20-20m35 20 20-20m35 20 20-20m35 20 20-20m35 20 20-20m35 20 20-20" stroke="#aa9579" fill="none"/><rect x="44" y="132" width="392" height="32" fill="#dce6fa" stroke="#3e6fce" stroke-width="2"/><path d="M58 148h364" stroke="#c62828"/><g stroke="#b86b16" stroke-width="1.5" fill="none">${[80, 160, 240, 320, 400].map((x) => `<path d="M${x} 73v47m-4-7 4 7 4-7"/>`).join("")}</g><g font-family="Arial" font-size="12" fill="#26354e" text-anchor="middle"><text x="240" y="57">Charges appliquées sur le dallage</text><text x="240" y="239">${m.length} × ${m.width} m · épaisseur ${m.thicknessCm} cm</text><text x="240" y="260">Support : sol préparé / couche de forme</text></g></svg>`;
}
