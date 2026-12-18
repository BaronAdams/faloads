import type { Floor, BuildingModel } from "./building";
import {
  compressionSection,
  hussonBeam,
  hussonSlab,
  preliminaryCentimetres,
} from "./preliminary";
import { columnPredim, wallPredim, fckOf, type Code } from "./engineering";
export function recommendColumn(
  N: number,
  concrete = "C25/30",
  code: Code = "ec2",
  height = 3,
) {
  if (code !== "ec2") return columnPredim(N, concrete, code).side;
  if (!(N > 0)) return null;
  try {
    return preliminaryCentimetres(
      compressionSection({
        N,
        fck: fckOf(concrete),
        l0: height,
        actualHeight: height,
      }).dimension,
    );
  } catch {
    return null;
  }
}
export function recommendWall(
  N: number,
  length: number,
  concrete = "C25/30",
  code: Code = "ec2",
  height = 3,
) {
  if (code !== "ec2") return wallPredim(N, length, concrete, code).e;
  if (!(N > 0)) return null;
  try {
    return preliminaryCentimetres(
      compressionSection({ N, fck: fckOf(concrete), l0: height, length })
        .dimension,
    );
  } catch {
    return null;
  }
}
export function recommendBeam(length: number, supportWidth = 0.3) {
  const r = hussonBeam([length], supportWidth);
  return `${preliminaryCentimetres(r.width)} × ${preliminaryCentimetres(r.height)}`;
}
export const recommendSlab = (span: number) =>
  preliminaryCentimetres(hussonSlab(span, "isolated", 1).thickness);

export function buildingPreliminaryRows(
  model: BuildingModel,
  floor: Floor,
  edges: {
    key: string;
    kind: string;
    label: string;
    length: number;
    g: number;
    q: number;
  }[],
) {
  const concrete = model.preliminaryConcrete ?? "C25/30";
  const rows = edges.map((e) => {
    const [direction, line, segment] = e.key.split(":");
    const a = direction === "h" ? `${segment},${line}` : `${line},${segment}`;
    const b =
      direction === "h"
        ? `${Number(segment) + 1},${line}`
        : `${line},${Number(segment) + 1}`;
    const supports = [floor.nodes[a], floor.nodes[b]].filter(Boolean);
    const supportWidth = Math.max(
      0.3,
      ...supports.map((s) => Math.max(s.b, s.h) / 100),
    );
    const value =
      e.kind === "wall"
        ? recommendWall(
            (1.35 * e.g + 1.5 * e.q) * e.length,
            e.length,
            concrete,
            "ec2",
            floor.height,
          )
        : null;
    return {
      id: e.key,
      label: e.label,
      value:
        e.kind === "wall"
          ? value
            ? `${value} cm`
            : "Étude spécifique"
          : `${recommendBeam(e.length, supportWidth)} cm`,
      method:
        e.kind === "wall"
          ? "Compression · l₀ = H"
          : "Travée isostatique supposée",
    };
  });
  for (const [key, p] of Object.entries(floor.panels)) {
    if (!p.exists || p.level.slab !== "dp" || p.mode !== "full") continue;
    const [i, j] = key.split(",").map(Number),
      span = Math.min(floor.spanX[i], floor.spanY[j]);
    if (span)
      rows.push({
        id: `slab-${key}`,
        label: p.label || `Dalle ${i + 1}–${j + 1}`,
        value: `${recommendSlab(span)} cm`,
        method: "Une direction · travée isolée supposée",
      });
  }
  return rows;
}
