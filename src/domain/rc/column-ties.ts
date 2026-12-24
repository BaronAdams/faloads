import { linkPaths } from "./bending";
type Point = [number, number];
export type ColumnTieLayout = {
  e_mm: number;
  k: number;
  m: number;
  pins_b?: number[];
  pins_h?: number[];
};
/** Centre-line geometry in mm; both supplementary ends turn 135° into the core. */
export function columnTiePaths(
  b: number,
  h: number,
  cover: number,
  phi: number,
  layout: ColumnTieLayout,
) {
  const mandrel = (phi <= 16 ? 4 : 7) * phi,
    radius = (mandrel + phi) / 2,
    tail = Math.max(10 * phi, 75);
  const arc = (x: number, y: number, from: number, to: number): Point[] =>
    Array.from({ length: 25 }, (_, i) => {
      const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180;
      return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
    });
  const cross = (x: number, height: number): Point[] => {
    const top = arc(x, cover + phi / 2 + radius, 180, 315),
      bottom = arc(x, height - cover - phi / 2 - radius, 180, 45);
    const a = top.at(-1)!,
      z = bottom.at(-1)!,
      d = tail / Math.sqrt(2);
    return [
      [a[0] + d, a[1] + d],
      ...top.reverse(),
      ...bottom,
      [z[0] + d, z[1] - d],
    ];
  };
  const supplementary: Point[][] = [
    ...(layout.pins_b ?? []).map((j) =>
      cross(layout.e_mm + ((b - 2 * layout.e_mm) * j) / (layout.k - 1), h),
    ),
    ...(layout.pins_h ?? []).map((j) =>
      cross(layout.e_mm + ((h - 2 * layout.e_mm) * j) / (layout.m + 1), b).map(
        ([x, y]) => [y, x] as Point,
      ),
    ),
  ];
  return {
    outer: linkPaths(b, h, cover, phi, mandrel, tail, 135),
    supplementary,
    mandrel,
    tail,
    angle: 135 as const,
  };
}
