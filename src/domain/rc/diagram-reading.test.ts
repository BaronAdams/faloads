import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults, rcColumnDefaults } from "./model";
import { rcBeamReading } from "./diagram-reading";
import { interpolateReading } from "../analysis-reading";
import type { RCResult } from "@/lib/rc-engine";
const compute = (m: unknown): RCResult =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 1e7,
    }),
  );
describe("BA force diagram readings", () => {
  it("reads both ELU envelope bounds on the same effective span axis", () => {
    const m = rcBeamDefaults();
    m.analysis.construction = "monolithic";
    const r = compute(m);
    const axis = rcBeamReading(m, r, "M", 650, 1, false)[0];
    const a = interpolateReading(axis.points!, axis.length / 2)!,
      b = interpolateReading(axis.series![0].points, axis.length / 2)!;
    expect(axis.length).toBe(r.effective_lengths_m[0]);
    expect(a.value).toBeGreaterThan(0);
    expect(b.value).toBeLessThanOrEqual(a.value);
    expect(a.y).toBeLessThan(axis.a.y);
    expect(a.x).toBeCloseTo((axis.a.x + axis.b.x) / 2);
  });
  it("uses the skill first-order profiles with explicit base-force design convention", () => {
    const m = rcColumnDefaults();
    m.loads.self_weight = false;
    m.loads.actions = m.loads.actions.slice(0, 1);
    m.loads.actions[0].moments.y.top = 20;
    m.loads.actions[0].moments.y.bottom = -10;
    const r = compute(m),
      p = r.diagrams[0];
    expect(p.y[0].z_m).toBe(0);
    expect(p.y.at(-1).z_m).toBe(m.geometry.l_m);
    expect(p.y[0].M_kNm).toBeCloseTo(-13.5);
    expect(p.y.at(-1).M_kNm).toBeCloseTo(27);
    expect(p.N_design_kN).toBe(r.combinations[0].N_base_kN);
  });
});
