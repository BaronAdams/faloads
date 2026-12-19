import type { RCResult } from "@/lib/rc-engine";
export const PLAN_COLORS: Record<string, string> = {
  PAPER: "#ffffff",
  STEEL: "#c62828",
  TENSION: "#c62828",
  COMPRESSION: "#1565c0",
  STIRRUPS: "#111111",
  TEXT: "#111111",
  DIMENSIONS: "#444444",
  CONCRETE: "#444444",
  FRAME: "#222222",
  DEMAND: "#b02b37",
  CAPACITY: "#226eb0",
  DEMAND_FILL: "#f8e3e5",
  CAPACITY_FILL: "#e2ecf8",
  SUPPORT_FILL: "#eef0f3",
};
export type StirrupRow = {
  id: string;
  start: number;
  end: number;
  spacing: number;
  intervals: number;
  count: number;
  phi: number;
};
export function stirrupRows(positions: number[], phi: number): StirrupRow[] {
  const rows: StirrupRow[] = [];
  for (let i = 1; i < positions.length; i++) {
    const spacing = (positions[i] - positions[i - 1]) * 1000,
      last = rows.at(-1);
    if (last && Math.abs(last.spacing - spacing) < 0.05) {
      last.end = positions[i] * 1000;
      last.intervals++;
      last.count++;
    } else
      rows.push({
        id: `T${rows.length + 1}`,
        start: positions[i - 1] * 1000,
        end: positions[i] * 1000,
        spacing,
        intervals: 1,
        count: i === 1 ? 2 : 1,
        phi,
      });
  }
  return rows;
}
export function steelSegments(
  r: RCResult,
  i: number,
  nappe: "bottom" | "top",
  a: number,
  b: number,
) {
  const data = r.bars[i][nappe].epure as { x_m: number; demand_kNm: number }[];
  const demand = (x: number) => {
    if (x <= data[0].x_m) return data[0].demand_kNm;
    if (x >= data.at(-1)!.x_m) return data.at(-1)!.demand_kNm;
    const k = data.findIndex((p) => p.x_m >= x),
      l = data[k - 1],
      h = data[k];
    return (
      l.demand_kNm +
      ((h.demand_kNm - l.demand_kNm) * (x - l.x_m)) / (h.x_m - l.x_m)
    );
  };
  const cuts = [a, ...data.map((p) => p.x_m).filter((x) => x > a && x < b), b];
  const segments: { a: number; b: number; layer: "TENSION" | "COMPRESSION" }[] =
    [];
  for (let j = 1; j < cuts.length; j++) {
    const layer =
        demand((cuts[j - 1] + cuts[j]) / 2) > 1e-6 ? "TENSION" : "COMPRESSION",
      last = segments.at(-1);
    if (last?.layer === layer) last.b = cuts[j];
    else segments.push({ a: cuts[j - 1], b: cuts[j], layer });
  }
  return segments;
}
