import { drawing, scaleFor, type PlanMetadata } from "./plans";

export type Point3 = [number, number, number];
export type RebarPath = {
  id: string;
  element?: number;
  mark: string;
  points: Point3[];
  layer: string;
  phi?: number;
  dash?: boolean;
};
export type OrthographicModel = {
  bounds: { length: number; ymin: number; ymax: number; height: number };
  concrete: Point3[][];
  steel: RebarPath[];
  labels?: { at: Point3; text: string }[];
  /** Horizontal stem section, foundation cages remain projected in full. */
  planCut?: { z: number; foundationTop: number };
};
export const orthoViews = ["plan", "long", "wide"] as const;
export type OrthoView = (typeof orthoViews)[number];
export function projectPoint(p: Point3, view: OrthoView): [number, number] {
  return view === "plan"
    ? [p[0], p[1]]
    : view === "long"
      ? [p[0], p[2]]
      : [p[1], p[2]];
}
export function pathsForView(
  model: OrthographicModel,
  view: OrthoView,
): RebarPath[] {
  if (view !== "plan" || !model.planCut) return model.steel;
  const { z, foundationTop } = model.planCut;
  const base = model.steel.filter(
    (p) => Math.max(...p.points.map((q) => q[2])) <= foundationTop + 1e-9,
  );
  const foundation = new Set(base);
  const upper = model.steel.filter((p) => !foundation.has(p));
  const crossing = upper
    .filter((p) => /^(1|2|R)$/.test(p.mark))
    .flatMap((p) => {
      const points: Point3[] = [];
      for (let i = 1; i < p.points.length; i++) {
        const a = p.points[i - 1],
          b = p.points[i];
        if ((a[2] - z) * (b[2] - z) > 0 || Math.abs(a[2] - b[2]) < 1e-9)
          continue;
        const t = (z - a[2]) / (b[2] - a[2]);
        points.push(a.map((q, j) => q + t * (b[j] - q)) as Point3);
      }
      return points.map((point, i) => ({
        ...p,
        id: p.id + `-cut-${i}`,
        points: [point],
      }));
    });
  const others = upper.filter((p) => !/^(1|2|R)$/.test(p.mark));
  const level = (p: RebarPath) =>
    p.points.reduce((sum, q) => sum + q[2], 0) / p.points.length;
  const levels = new Map<string, number>();
  for (const p of others)
    if (
      !levels.has(p.mark) ||
      Math.abs(level(p) - z) < Math.abs(levels.get(p.mark)! - z)
    )
      levels.set(p.mark, level(p));
  return [
    ...base,
    ...crossing,
    ...others.filter((p) => Math.abs(level(p) - levels.get(p.mark)!) < 1e-6),
  ];
}
export function addPath(
  model: OrthographicModel,
  mark: string,
  points: Point3[],
  layer = "STIRRUPS",
  phi = 6,
  dash = false,
) {
  const path = {
    id: `${mark}-${model.steel.length}`,
    mark,
    points,
    layer,
    phi,
    dash,
  };
  model.steel.push(path);
  return path;
}
/** U in a physical plane: return direction u, bend across v. Dimensions in metres. */
export function uPoints(
  center: Point3,
  u: Point3,
  v: Point3,
  width: number,
  length: number,
): Point3[] {
  return [
    [length, -width / 2],
    [width / 3, -width / 2],
    [0, -width / 4],
    [0, width / 4],
    [width / 3, width / 2],
    [length, width / 2],
  ].map(([a, b]) => center.map((q, i) => q + u[i] * a + v[i] * b) as Point3);
}
export function pinPoints(
  a: Point3,
  b: Point3,
  tangent: Point3,
  phi: number,
): Point3[] {
  const span = Math.hypot(...b.map((q, i) => q - a[i]));
  const radius = Math.min((2.5 * phi) / 1000, span / 4);
  const at = (t: number, s: number) =>
    a.map((q, i) => q + (b[i] - q) * t + tangent[i] * s) as Point3;
  const h = radius / Math.max(span, 1e-9);
  return [
    at(h, radius),
    at(0, 0),
    at(h, -radius),
    at(1 - h, -radius),
    at(1, 0),
    at(1 - h, radius),
  ];
}
export function tieWire(
  model: OrthographicModel,
  at: Point3,
  tangent: Point3,
  vertical: Point3 = [0, 0, 1],
) {
  const p = (a: number, b: number) =>
    at.map((q, i) => q + 0.022 * (a * tangent[i] + b * vertical[i])) as Point3;
  addPath(model, "L", [p(-1, -1), p(1, 1)]);
  addPath(model, "L", [p(-1, 1), p(1, -1)]);
}
export function boxEdges(
  x: number,
  y: number,
  z: number,
  w: number,
  t: number,
  h: number,
): Point3[][] {
  const bottom: Point3[] = [
    [x, y, z],
    [x + w, y, z],
    [x + w, y + t, z],
    [x, y + t, z],
    [x, y, z],
  ];
  return [
    bottom,
    bottom.map((p) => [p[0], p[1], z + h] as Point3),
    ...bottom.slice(0, 4).map((p) => [p, [p[0], p[1], z + h] as Point3]),
  ];
}

/** One complete structure, three projections of the SAME physical bars, one scale.
 * Coincident projections are drawn once; no length of the structure is cropped. */
export function orthographicPlan(
  model: OrthographicModel,
  title: string,
  number: string,
  meta: PlanMetadata,
  legend: string[],
) {
  const b = model.bounds;
  const ratio = Math.max(
    scaleFor(b.length * 1000, 158),
    scaleFor((b.ymax - b.ymin) * 1000, 40),
    scaleFor(b.height * 1000, 64),
  );
  const k = 1000 / ratio;
  const d = drawing(title, number, `1:${ratio}`, meta);
  const f = (n: number) => Number(n.toFixed(3)).toLocaleString("fr-FR");
  const toPaper = (p: Point3, view: OrthoView): [number, number] => {
    const [a, c] = projectPoint(p, view);
    if (view === "plan") return [30 + a * k, 126 + (c - b.ymin) * k];
    if (view === "long") return [30 + a * k, 105 - c * k];
    return [225 + (a - b.ymin) * k, 105 - c * k];
  };
  const titles = {
    long: "PROFIL DE LONG · X–Z",
    wide: "PROFIL DE LARGE · Y–Z",
    plan: "VUE EN PLAN · X–Y",
  };
  for (const view of orthoViews) {
    d.text(
      view === "wide" ? 214 : 25,
      view === "plan" ? 119 : 30,
      titles[view] +
        (view === "plan" && model.planCut
          ? ` · voile coupé à z = ${f(model.planCut.z)} m`
          : ""),
      3,
    );
    const seen = new Set<string>();
    for (const path of model.concrete) {
      const points = path.map((p) => toPaper(p, view));
      d.line(points, "CONCRETE");
    }
    const visible = pathsForView(model, view);
    for (const bar of visible) {
      const points = bar.points.map((p) => toPaper(p, view));
      const key = `${bar.layer}|${bar.dash}|${points.map((p) => p.map((v) => v.toFixed(3)).join(",")).join(";")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const first = points[0];
      const extent = Math.max(
        ...points.map((p) => Math.hypot(p[0] - first[0], p[1] - first[1])),
      );
      if (extent < 0.05) {
        if (bar.mark !== "L")
          d.circle(
            first[0],
            first[1],
            Math.max(0.18, (bar.phi ?? 6) / ratio / 2),
            bar.layer,
          );
      } else d.line(points, bar.layer, bar.dash);
    }
    // Rappels coudés courts : cheminement entièrement hors du treillis.
    const right =
      view === "wide" ? 225 + (b.ymax - b.ymin) * k : 30 + b.length * k;
    const marks = [...new Set(visible.map((p) => p.mark))].filter((m) =>
      /^(V|H|[1-4](a|H)?|R|RH|U|E|C|L|VJ|ER|CR)$/.test(m),
    );
    const lo = view === "plan" ? 128 : Math.max(39, 105 - b.height * k),
      hi = view === "plan" ? 170 : 102;
    const entries = marks
      .map((mark) => {
        const ys = visible
          .filter((p) => p.mark === mark)
          .flatMap((p) => p.points.map((q) => toPaper(q, view)[1]));
        return {
          mark,
          y: Math.max(
            lo,
            Math.min(hi, (Math.min(...ys) + Math.max(...ys)) / 2),
          ),
        };
      })
      .sort((a, b) => a.y - b.y);
    const gap = Math.min(5, (hi - lo) / Math.max(1, entries.length - 1));
    for (let i = 1; i < entries.length; i++)
      entries[i].y = Math.max(entries[i].y, entries[i - 1].y + gap);
    if (entries.length)
      entries[entries.length - 1].y = Math.min(
        hi,
        entries[entries.length - 1].y,
      );
    for (let i = entries.length - 2; i >= 0; i--)
      entries[i].y = Math.min(entries[i].y, entries[i + 1].y - gap);
    entries.forEach(({ mark, y }, i) => {
      const label: [number, number] = [right + 10, y];
      let anchor: [number, number] = [right, y],
        best = Infinity;
      for (const bar of visible.filter((p) => p.mark === mark)) {
        const points = bar.points.map((p) => toPaper(p, view));
        for (let j = 0; j < points.length; j++) {
          const a = points[j],
            b = points[Math.min(j + 1, points.length - 1)],
            dx = b[0] - a[0],
            dy = b[1] - a[1];
          const t = Math.max(
            0,
            Math.min(
              1,
              ((label[0] - a[0]) * dx + (y - a[1]) * dy) /
                (dx * dx + dy * dy || 1),
            ),
          );
          const q: [number, number] = [a[0] + dx * t, a[1] + dy * t],
            distance = Math.hypot(q[0] - label[0], q[1] - y);
          if (distance < best) {
            best = distance;
            anchor = q;
          }
        }
      }
      const rail = right + 2 + (i % 3) * 0.8;
      d.line(
        [anchor, [rail, anchor[1]], [rail, y], [label[0] - 1, y]],
        "DIMENSIONS",
      );
      d.circle(anchor[0], anchor[1], 0.25, "DIMENSIONS");
      d.text(label[0], y, mark, 2.6);
    });
    if (view === "plan")
      for (const label of model.labels ?? []) {
        const at = toPaper(label.at, view);
        d.text(at[0] + 1, at[1] + 3, label.text, 2.6);
      }
  }
  d.dim(30, 30 + b.length * k, 112, `L = ${f(b.length)} m`);
  d.dim(225, 225 + (b.ymax - b.ymin) * k, 112, `B = ${f(b.ymax - b.ymin)} m`);
  d.dim(
    30,
    30 + b.length * k,
    126 + (b.ymax - b.ymin) * k + 6,
    `L = ${f(b.length)} m`,
  );
  const top = 105 - b.height * k;
  d.line(
    [
      [23, top],
      [23, 105],
    ],
    "DIMENSIONS",
  );
  for (const y of [top, 105])
    d.line(
      [
        [21.5, y],
        [24.5, y],
      ],
      "DIMENSIONS",
    );
  d.text(21, (top + 105) / 2, `H = ${f(b.height)} m`, 2.6, undefined, "right");
  for (const item of d.plan.items)
    if (item.kind === "text" && /^(L|B) = /.test(item.text)) item.size = 2.6;
  const pitch = Math.min(3.4, 50 / Math.max(1, legend.length - 1));
  legend.forEach((text, i) => d.text(207, 121 + i * pitch, text, 2.6));
  return d.plan;
}
