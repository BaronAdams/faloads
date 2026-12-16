import { drawing } from "./plans";
export type TransverseDetail = {
  phi: number;
  verticalPhi: number;
  horizontalPhi: number;
  required: boolean;
  dense: boolean;
  thickness: number;
  cover: number;
  verticalSpacing: number;
  horizontalSpacing: number;
  fck: number;
  fyk: number;
};
export function transverseRules(s: TransverseDetail) {
  const phi = [6, 8, 10, 12, 14, 16].find(
    (v) => v >= Math.max(6, s.phi, s.verticalPhi / 4),
  )!;
  // Keep pins at intersections; each pitch is <= 0.5 m, hence density >= 4/m².
  const sx = s.dense
    ? s.verticalSpacing
    : s.verticalSpacing * Math.max(1, Math.floor(0.5 / s.verticalSpacing));
  const maximum = s.dense
    ? 0.6 * Math.min((20 * s.verticalPhi) / 1000, s.thickness, 0.4)
    : 0.5;
  const sy =
    s.horizontalSpacing * Math.floor((maximum + 1e-10) / s.horizontalSpacing);
  // Dense frames can have an independent vertical pitch when the horizontal mesh is wider.
  const pitch = sy > 0 ? sy : Math.floor(maximum * 100) / 100;
  const fctd = (0.7 * 0.3 * s.fck ** (2 / 3)) / 1.5;
  const lbd = Math.max(
    ((s.horizontalPhi / 1000) * (s.fyk / 1.15)) / (4 * 2.25 * fctd),
    (10 * s.horizontalPhi) / 1000,
    0.1,
  );
  return {
    phi,
    sx,
    sy: pitch,
    density: 1 / (sx * pitch),
    mandrel: 4 * phi,
    tail: Math.max(10 * phi, 75),
    returnLength: lbd,
    fitting:
      s.thickness * 1000 - 2 * s.cover - phi >= 5 * phi &&
      s.thickness * 1000 -
        2 *
          (s.cover +
            (s.required ? phi : 0) +
            s.verticalPhi +
            s.horizontalPhi / 2) >=
        5 * s.horizontalPhi,
  };
}
type Pen = ReturnType<typeof drawing>;
/** Measured polylines, same geometry in the canvas/PDF/DXF. */
export function drawU(
  d: Pen,
  x: number,
  y: number,
  width: number,
  length: number,
  angle = 0,
  dash = false,
) {
  const cs = Math.cos(angle),
    sn = Math.sin(angle);
  const p = (a: number, b: number): [number, number] => [
    x + cs * a - sn * b,
    y + sn * a + cs * b,
  ];
  d.line(
    [
      p(length, -width / 2),
      p(width / 3, -width / 2),
      p(0, -width / 4),
      p(0, width / 4),
      p(width / 3, width / 2),
      p(length, width / 2),
    ],
    "STIRRUPS",
    dash,
  );
}
export function drawPin(d: Pen, x: number, y: number, span: number, angle = 0) {
  const cs = Math.cos(angle),
    sn = Math.sin(angle),
    h = Math.min(1.8, span / 4);
  const p = (a: number, b: number): [number, number] => [
    x + cs * a - sn * b,
    y + sn * a + cs * b,
  ];
  d.line(
    [
      p(h, -span / 2 + h),
      p(0, -span / 2),
      p(-h, -span / 2 + h),
      p(-h, span / 2 - h),
      p(0, span / 2),
      p(h, span / 2 - h),
    ],
    "STIRRUPS",
  );
}
export function drawTieWire(d: Pen, x: number, y: number) {
  d.line(
    [
      [x - 0.5, y - 0.5],
      [x + 0.5, y + 0.5],
    ],
    "STIRRUPS",
  );
  d.line(
    [
      [x - 0.5, y + 0.5],
      [x + 0.5, y - 0.5],
    ],
    "STIRRUPS",
  );
}
