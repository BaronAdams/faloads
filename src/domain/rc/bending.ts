import { steelSegments } from "./plan-data";
import type { RCResult } from "@/lib/rc-engine";
type Point = [number, number];
type Anchorage = {
  shape?: string;
  compression?: boolean;
  requested?: string;
  bend_unavailable?: boolean;
};
export const isBentAnchorage = (end: Anchorage) =>
  end.shape === "bend90" || end.shape === "hook135";
export function beamEndShapeName(end: Anchorage) {
  if (end.bend_unavailable)
    return end.requested === "hook135"
      ? "Crochet 135° impossible"
      : "Coude 90° impossible";
  if (end.shape === "hook135") return "Crochet 135° vers l’intérieur";
  if (end.shape === "bend90") return "Coude 90°";
  return end.compression ? "Droit comprimé" : "Droit";
}

/** Same physical centre-line as the engine: x in m, y from beam top in mm. */
export function beamBarPath(
  g: any,
  bottom: boolean,
  height: number,
  fallbackOffset: number,
): Point[] {
  const offset = g.bars?.[0]?.offset_mm ?? fallbackOffset;
  const y = bottom ? height - offset : offset,
    direction = bottom ? -1 : 1;
  const end = (side: "left" | "right"): Point[] => {
    const detail = g.end_details?.[side];
    if (!detail) return [[side === "left" ? g.start_m : g.end_m, y]];
    return detail.points_mm.map(([out, inward]: Point) => [
      detail.face_m + (side === "left" ? -out : out) / 1000,
      y + direction * inward,
    ]);
  };
  return [...end("left").reverse(), ...end("right")];
}
export function beamBarSegments(
  r: RCResult,
  i: number,
  nappe: "bottom" | "top",
  g: any,
  height: number,
  offset: number,
) {
  const path = beamBarPath(g, nappe === "bottom", height, offset);
  return path.slice(1).flatMap((to, k) => {
    const from = path[k],
      dx = to[0] - from[0];
    if (Math.abs(dx) < 1e-10)
      return [
        {
          points: [from, to],
          layer: steelSegments(r, i, nappe, from[0] - 1e-9, from[0] + 1e-9)[0]
            .layer,
        },
      ];
    const parts = steelSegments(
      r,
      i,
      nappe,
      Math.min(from[0], to[0]),
      Math.max(from[0], to[0]),
    );
    const ordered =
      dx < 0 ? parts.reverse().map((s) => ({ ...s, a: s.b, b: s.a })) : parts;
    return ordered.map((s) => ({
      points: [
        [s.a, from[1] + ((to[1] - from[1]) * (s.a - from[0])) / dx],
        [s.b, from[1] + ((to[1] - from[1]) * (s.b - from[0])) / dx],
      ] as Point[],
      layer: s.layer,
    }));
  });
}

/** Closed link and its two actual returns, including the rounded corners. */
export function linkPaths(
  width: number,
  height: number,
  cover: number,
  phi: number,
  mandrel: number,
  tail: number,
  angle: 90 | 135,
): Point[][] {
  const x = cover + phi / 2,
    y = cover + phi / 2,
    w = width - 2 * x,
    h = height - 2 * y,
    r = (mandrel + phi) / 2;
  const arc = (cx: number, cy: number, a: number, b: number) =>
    Array.from({ length: 19 }, (_, j) => {
      const theta = ((a + ((b - a) * j) / 18) * Math.PI) / 180;
      return [cx + r * Math.cos(theta), cy + r * Math.sin(theta)] as Point;
    });
  const first: Point[] = [
    [x, y + r],
    [x, y + h - r],
    ...arc(x + r, y + h - r, 180, 90),
    [x + w - r, y + h],
    ...arc(x + w - r, y + h - r, 90, 0),
    [x + w, y + r],
    ...arc(x + w - r, y + r, 0, -90),
    [x + r, y],
    ...arc(x + r, y + r, -90, -90 - angle),
  ];
  const last = first.at(-1)!,
    theta = ((-90 - angle) * Math.PI) / 180;
  first.push([
    last[0] + tail * Math.sin(theta),
    last[1] - tail * Math.cos(theta),
  ]);
  const second = arc(x + r, y + r, 180, 180 + angle),
    end = second.at(-1)!,
    t = ((180 + angle) * Math.PI) / 180;
  second.push([end[0] - tail * Math.sin(t), end[1] + tail * Math.cos(t)]);
  return [first, second];
}
