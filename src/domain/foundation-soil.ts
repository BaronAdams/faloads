import { z } from "zod";

export const soilLayerSchema = z.object({
  name: z.string().trim().max(90),
  thickness: z.number().positive().max(100),
  weight: z.number().min(0).max(100),
  testRef: z.string().trim().max(90),
  pressure: z.number().min(0).max(1e7),
  modulus: z.number().min(0).max(1e5),
  cone: z.number().min(0).max(1e7),
});

export type SoilLayer = z.infer<typeof soilLayerSchema>;
export const soilColors = [
  "#d9ac75",
  "#9cc9c0",
  "#a4b7d5",
  "#cfafd3",
  "#d6cb80",
  "#9bb6a0",
];

export function soilIntervals(layers: SoilLayer[]) {
  let depth = 0;
  return layers.map((layer, i) => {
    const top = depth;
    depth += layer.thickness;
    return {
      ...layer,
      top,
      bottom: depth,
      color: soilColors[i % soilColors.length],
      number: i + 1,
    };
  });
}
