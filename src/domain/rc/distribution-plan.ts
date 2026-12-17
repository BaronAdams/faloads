import { drawing, scaleFor, type PlanMetadata } from "./plans";
import type { OrthographicModel, Point3 } from "./orthographic-plan";
import { drawPin, drawTieWire } from "./transverse-details";

export type Pen = ReturnType<typeof drawing>;
export const planNumber = (n: number) =>
  Number(n.toFixed(2))
    .toLocaleString("fr-FR")
    .replace(/[\u202f\u00a0]/g, " ");
/** Same endpoint convention as wallBarPositions, without allocating N positions. */
export function barDistribution(
  length: number,
  axis: number,
  maximumPitch: number,
) {
  if (
    !Number.isFinite(length + axis + maximumPitch) ||
    length < 0 ||
    axis < 0 ||
    maximumPitch <= 0
  )
    throw Error("Répartition de barres invalide.");
  const start = Math.min(axis, length / 2),
    free = Math.max(0, length - 2 * start);
  const intervals = Math.max(1, Math.ceil(free / maximumPitch));
  return {
    count: free > 1e-9 ? intervals + 1 : 1,
    pitch: free > 1e-9 ? free / intervals : 0,
    start,
    end: length - start,
  };
}
export function doubleArrow(
  d: Pen,
  a: [number, number],
  b: [number, number],
  layer = "DIMENSIONS",
) {
  d.line([a, b], layer);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (length < 0.1) return;
  const u = [(b[0] - a[0]) / length, (b[1] - a[1]) / length],
    v = [-u[1], u[0]];
  for (const [p, sign] of [
    [a, 1],
    [b, -1],
  ] as const)
    d.line(
      [
        [
          p[0] + sign * u[0] * 1.4 + v[0] * 0.65,
          p[1] + sign * u[1] * 1.4 + v[1] * 0.65,
        ],
        p,
        [
          p[0] + sign * u[0] * 1.4 - v[0] * 0.65,
          p[1] + sign * u[1] * 1.4 - v[1] * 0.65,
        ],
      ],
      layer,
    );
}
export function quantity(
  mark: string,
  n: ReturnType<typeof barDistribution>,
  phi: number,
) {
  return n.count === 1
    ? `${mark} · 1 HA${phi} · barre unique`
    : `${mark} · ${n.count} HA${phi} · e = ${planNumber(n.pitch * 100)} cm`;
}
export function schematicSheet(
  title: string,
  number: string,
  meta: PlanMetadata,
) {
  return drawing(title, number, "Schémas cotés sans échelle", meta);
}
export type Plate = {
  title: string;
  length: number;
  height: number;
  x: number;
  y: number;
  width: number;
  heightOnPaper: number;
  rows: { z: number; upper: string; lower: string; right?: string }[];
  horizontal: string;
  pins: boolean;
  dense: boolean;
  joint?: number;
};
/** Longitudinal schedule: visible repetition is symbolic, quantities are exact. */
export function distributionPlate(d: Pen, p: Plate) {
  const { x, y, width: W, heightOnPaper: H } = p;
  d.text(x, y - 12, p.title, 3);
  d.text(
    x,
    y - 7,
    `L = ${planNumber(p.length)} m · H = ${planNumber(p.height)} m`,
    2.5,
  );
  d.text(x, y - 3, "Longueur schématique", 2.3);
  d.rect(x, y, W, H);
  const top = y + 5,
    bottom = y + H - 5;
  // Show real bar directions, with a bounded number of symbols at the edges.
  for (const u of [5, 9, W - 9, W - 5])
    d.line(
      [
        [x + u, y + 2],
        [x + u, y + H - 2],
      ],
      "STEEL",
    );
  for (const z of [
    top,
    top + (bottom - top) / 4,
    (top + bottom) / 2,
    bottom - (bottom - top) / 4,
    bottom,
  ]) {
    d.line(
      [
        [x + 2, z],
        [x + 12, z],
      ],
      "COMPRESSION",
    );
    d.line(
      [
        [x + W - 12, z],
        [x + W - 2, z],
      ],
      "COMPRESSION",
    );
  }
  // Break symbols declare the deliberately shortened length.
  for (const yy of [y, y + H])
    d.line(
      [
        [x + W / 2 - 3, yy - 1],
        [x + W / 2 - 1, yy + 1],
        [x + W / 2 + 1, yy - 1],
        [x + W / 2 + 3, yy + 1],
      ],
      "CONCRETE",
    );
  for (const row of p.rows) {
    const yy = bottom - (row.z / p.height) * (bottom - top);
    doubleArrow(d, [x + 15, yy], [x + W - 15, yy]);
    d.text(x - 2, yy, `z ${planNumber(row.z)}`, 2.5, undefined, "right");
    if (row.right) {
      d.text(x + W * 0.25, yy - 2.5, row.upper, 2.6, undefined, "center");
      d.text(x + W * 0.75, yy - 2.5, row.right, 2.6, undefined, "center");
    } else {
      d.text(x + W / 2, yy - 2.5, row.upper, 2.6, undefined, "center");
      d.text(x + W / 2, yy + 2.5, row.lower, 2.6, undefined, "center");
    }
  }
  doubleArrow(d, [x + 2.5, top], [x + 2.5, bottom], "COMPRESSION");
  d.line(
    [
      [x + 2, top],
      [x + 11, top],
    ],
    "STIRRUPS",
  );
  d.line(
    [
      [x + W - 11, top],
      [x + W - 2, top],
    ],
    "STIRRUPS",
  );
  d.text(x + 2, y + 2, "U", 2.3);
  d.text(x + W - 4, y + 2, "U", 2.3);
  if (p.pins)
    for (const xx of [x + 7, x + W - 7])
      for (const yy of [y + H * 0.27, y + H * 0.73]) drawPin(d, xx, yy, 2.5);
  if (p.dense)
    for (const yy of [y + H * 0.27, y + H * 0.73])
      d.line(
        [
          [x + 3, yy],
          [x + W - 3, yy],
        ],
        "STIRRUPS",
      );
  for (const xx of [x + 5, x + W - 5]) drawTieWire(d, xx, top);
  if (p.joint !== undefined) {
    const xx = x + 4 + Math.max(0, Math.min(1, p.joint / p.length)) * (W - 8);
    const jointY = y + H * 0.64;
    d.line(
      [
        [xx - 1.5, jointY - 1.5],
        [xx, jointY + 1.5],
        [xx + 1.5, jointY - 1.5],
      ],
      "STIRRUPS",
      true,
    );
    const left = xx > x + W * 0.75;
    d.text(
      xx + (left ? -2 : 2),
      jointY,
      "VJ",
      2.3,
      undefined,
      left ? "right" : "left",
    );
  }
  d.text(x + W / 2, y + H + 5, p.horizontal, 2.6, undefined, "center");
}
/** Transverse profile keeps an isotropic scale independent of the wall length. */
export function transverseProfile(
  d: Pen,
  model: OrthographicModel,
  box: { x: number; y: number; width: number; height: number },
) {
  const b = model.bounds,
    ratio = Math.max(
      scaleFor((b.ymax - b.ymin) * 1000, box.width),
      scaleFor(b.height * 1000, box.height),
    );
  const k = 1000 / ratio,
    base = box.y + box.height;
  const p = (q: Point3): [number, number] => [
    box.x + (q[1] - b.ymin) * k,
    base - q[2] * k,
  ];
  d.text(box.x - 3, box.y - 6, `PROFIL TRANSVERSAL · 1:${ratio}`, 3);
  const seen = new Set<string>();
  for (const path of model.concrete) d.line(path.map(p), "CONCRETE");
  for (const bar of model.steel) {
    const points = bar.points.map(p),
      key =
        bar.layer +
        bar.dash +
        points.map((q) => q.map((v) => v.toFixed(3)).join(",")).join(";");
    if (seen.has(key)) continue;
    seen.add(key);
    const a = points[0];
    if (points.every((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) < 0.05)) {
      if (bar.mark !== "L")
        d.circle(
          a[0],
          a[1],
          Math.max(0.18, (bar.phi ?? 6) / ratio / 2),
          bar.layer,
        );
    } else d.line(points, bar.layer, bar.dash);
  }
  d.dim(
    box.x,
    box.x + (b.ymax - b.ymin) * k,
    base + 5,
    `B = ${planNumber(b.ymax - b.ymin)} m`,
  );
  return { ratio, p };
}
