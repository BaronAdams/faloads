import type { RCBeamModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import type { ReadingMember } from "../analysis-reading";
import { beamEnvelope, type BeamCurve } from "./visual-data";
export function rcBeamGeometry(
  m: RCBeamModel,
  r: RCResult | undefined,
  view: string,
  H: number,
  u: number,
  compact: boolean,
) {
  const lens = m.spans.map((s) => s.ln_m),
    total = lens.reduce((a, b) => a + b, 0),
    xs = [80];
  for (const l of lens) xs.push(xs.at(-1)! + (840 * l) / total);
  const isDiagram = ["M", "V", "T", "redistributed", "cutoff"].includes(view),
    y = compact ? H * (isDiagram ? 0.5 : 0.35) : Math.min(240, H * 0.44),
    depth = Math.min(44 * u, 38);
  const traces: BeamCurve[][] = r
    ? view === "T"
      ? (r.torsion?.traces ?? []).map((points: any[]) =>
          points.map((p: any) => ({
            x_m: p.x_m,
            Mmax_kNm: p.Tmax_kNm,
            Mmin_kNm: p.Tmin_kNm,
            Vmax_kN: 0,
            Vmin_kN: 0,
          })),
        )
      : beamEnvelope(
          r,
          view === "redistributed"
            ? "redistributed"
            : view === "M"
              ? "elastic"
              : "design",
        )
    : [];
  const all =
    view === "cutoff"
      ? (r?.bars.flatMap((b: any) =>
          [...b.bottom.epure, ...b.top.epure].map((p: any) => ({
            ...p,
            Mmax_kNm: Math.max(p.demand_kNm, p.capacity_kNm),
            Mmin_kNm: 0,
          })),
        ) ?? [])
      : traces.flat();
  const max = Math.max(
    1,
    ...all.flatMap((p: any) =>
      view === "V"
        ? [Math.abs(p.Vmax_kN), Math.abs(p.Vmin_kN)]
        : [Math.abs(p.Mmax_kNm), Math.abs(p.Mmin_kNm)],
    ),
  );
  return {
    xs,
    isDiagram,
    y,
    depth,
    traces,
    amp: (compact ? 110 * u : Math.min(100, H * 0.2)) / max,
  };
}
export function rcBeamReading(
  m: RCBeamModel,
  r: RCResult,
  view: string,
  H: number,
  u: number,
  compact: boolean,
): ReadingMember[] {
  const { xs, y, traces, amp } = rcBeamGeometry(m, r, view, H, u, compact),
    field = view === "T" ? "T" : view === "V" ? "V" : "M";
  return traces.map((points, i) => {
    const L = r.effective_lengths_m[i],
      x = (z: number) => xs[i] + ((xs[i + 1] - xs[i]) * z) / L;
    const curve = (which: "max" | "min") =>
      points.map((p) => {
        const value =
          field === "V"
            ? which === "max"
              ? p.Vmax_kN
              : p.Vmin_kN
            : which === "max"
              ? p.Mmax_kNm
              : p.Mmin_kNm;
        return { station: p.x_m, x: x(p.x_m), y: y - value * amp, value };
      });
    return {
      id: `rc-span-${i}`,
      label: m.spans[i].name,
      a: { x: xs[i], y },
      b: { x: xs[i + 1], y },
      length: L,
      points: curve("max"),
      valueLabel: `${field} max`,
      series: [{ id: "min", label: `${field} min`, points: curve("min") }],
    };
  });
}
