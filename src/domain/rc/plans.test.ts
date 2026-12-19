import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import DxfParser from "dxf-parser";
import { rcBeamDefaults, rcColumnDefaults, type RCModel } from "./model";
import { beamEnvelope, columnStirrups } from "./visual-data";
import { rcPlans, planTikz } from "./plans";
import { planDxf } from "./plan-dxf";
import type { RCResult } from "@/lib/rc-engine";
import { PLAN_COLORS, steelSegments, stirrupRows } from "./plan-data";
const compute = (m: RCModel): RCResult =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 10000000,
    }),
  );
const meta = {
  project: "Poutre du hall",
  author: "Bureau d’études",
  date: "28/11/2026",
};
const beam = rcBeamDefaults();
beam.analysis.construction = "monolithic";
beam.analysis.redistribution = true;
beam.spans.push({ ...beam.spans[0], id: "span-2", name: "Travée 2", ln_m: 4 });
beam.supports.push({ ...beam.supports[0], id: "support-3" });
const r = compute(beam),
  column = rcColumnDefaults(),
  cr = compute(column);
describe("Reinforcement drawings retain calculated geometry", () => {
  it("assigns tension red and compression/mounting blue, including top tension over supports", () => {
    expect(PLAN_COLORS.TENSION).toBe("#c62828");
    expect(PLAN_COLORS.COMPRESSION).toBe("#1565c0");
    const top = steelSegments(r, 0, "top", 0, r.effective_lengths_m[0]);
    expect(new Set(top.map((s) => s.layer))).toEqual(
      new Set(["COMPRESSION", "TENSION"]),
    );
    expect(top.at(-1)!.layer).toBe("TENSION");
    for (const nappe of ["top", "bottom"] as const)
      for (const g of r.bars[0][nappe].groups) {
        const segments = steelSegments(r, 0, nappe, g.start_m, g.end_m);
        expect(segments[0].a).toBe(g.start_m);
        expect(segments.at(-1)!.b).toBe(g.end_m);
        expect(segments.reduce((sum, s) => sum + s.b - s.a, 0)).toBeCloseTo(
          g.end_m - g.start_m,
          10,
        );
        for (let j = 1; j < segments.length; j++)
          expect(segments[j].a).toBe(segments[j - 1].b);
      }
    const plans = rcPlans(beam, r, meta);
    const layers = new Set(plans[0].items.map((p) => p.layer));
    expect(layers.has("TENSION")).toBe(true);
    expect(layers.has("COMPRESSION")).toBe(true);
  });
  it("counts shared stirrups once and retains the actual intervals", () => {
    const rows = stirrupRows([0, 0.1, 0.2, 0.4, 0.6, 0.65], 8);
    expect(rows.map((z) => [z.spacing, z.intervals, z.count])).toEqual([
      [100, 2, 3],
      [200, 2, 2],
      [50.00000000000004, 1, 1],
    ]);
    expect(rows.reduce((sum, z) => sum + z.count, 0)).toBe(6);
    for (const [m, result] of [
      [beam, r],
      [column, cr],
    ] as const) {
      const positions =
        m.kind === "rc-column"
          ? columnStirrups(m, result)
          : result.shear[0].positions_m;
      expect(
        stirrupRows(positions, m.detailing.phi_t_mm).reduce(
          (sum, z) => sum + z.count,
          0,
        ),
      ).toBe(positions.length);
      const sheet = rcPlans(m, result, meta)[0];
      const labels = sheet.items
        .filter((p) => p.kind === "text")
        .map((p) => p.text);
      expect(labels).toContain("PRESCRIPTIONS TECHNIQUES");
      const schedule = rcPlans(m, result, meta).find((p) =>
        p.number.endsWith("-N"),
      )!;
      expect(
        schedule.items.some((p) => p.kind === "text" && p.text === "T1"),
      ).toBe(true);
      expect(
        schedule.items.some(
          (p) => p.kind === "text" && p.text === "Nomenclature",
        ),
      ).toBe(true);
      expect(sheet.footer).toBe("embedded");
    }
  });
  it("paginates dense schedules without duplicating or dropping reinforcement rows", () => {
    const dense = structuredClone(r);
    const originals = structuredClone(dense.bars[0].top.groups);
    dense.bars[0].top.groups = Array.from({ length: 28 }, (_, i) => ({
      ...originals[0],
      id: `extra${i}`,
    }));
    dense.shear[0].positions_m = Array.from(
      { length: 15 },
      (_, i) => (i * i) / 100,
    );
    const sheets = rcPlans(beam, dense, meta);
    const labels = sheets
      .filter((p) => p.number.startsWith("BA-B01") && p.number.endsWith("-N"))
      .flatMap((p) => p.items)
      .filter((p) => p.kind === "text")
      .map((p) => p.text);
    for (let i = 1; i <= 28; i++)
      expect(labels.filter((s) => s === `H${i}`)).toHaveLength(1);
    for (let i = 1; i <= 14; i++)
      expect(labels.filter((s) => s === `T${i}`)).toHaveLength(1);
    expect(sheets.some((s) => s.number === "BA-B01-3-N")).toBe(true);
    expect(planTikz(sheets[0], true)).toContain("\\setmainfont{Arial}");
  });
  it("separates elastic and accepted redistributed envelopes while retaining nodal continuity", () => {
    const elastic = beamEnvelope(r, "elastic"),
      redistributed = beamEnvelope(r, "redistributed");
    expect(r.redistribution.length).toBeGreaterThan(0);
    expect(elastic[0].at(-1)!.Mmin_kNm).toBeCloseTo(elastic[1][0].Mmin_kNm, 8);
    expect(redistributed[0].at(-1)!.Mmin_kNm).toBeCloseTo(
      redistributed[1][0].Mmin_kNm,
      8,
    );
    expect(Math.abs(redistributed[0].at(-1)!.Mmin_kNm)).toBeLessThan(
      Math.abs(elastic[0].at(-1)!.Mmin_kNm),
    );
    for (let i = 0; i < 2; i++)
      for (const p of redistributed[i])
        expect(p.Mmax_kNm).toBeCloseTo(
          r.traces[i].find((v: any) => Math.abs(v.x_m - p.x_m) < 1e-8)
            ?.Mmax_kNm ?? p.Mmax_kNm,
          6,
        );
  });
  it("plots the anchorage resistance ramps and the shifted design envelope", () => {
    for (const b of r.bars)
      for (const k of ["top", "bottom"]) {
        expect(b[k].epure.length).toBeGreaterThan(160);
        for (const p of b[k].epure)
          expect(
            [p.x_m, p.capacity_kNm, p.demand_kNm].every(Number.isFinite),
          ).toBe(true);
        // A sampled minimum cannot be worse than the exact analytic minimum.
        const eligible = b[k].epure.filter(
          (p: any) =>
            p.x_m >= 0.15 &&
            p.x_m <= r.effective_lengths_m[r.bars.indexOf(b)] - 0.15,
        );
        expect(
          Math.min(...eligible.map((p: any) => p.capacity_kNm - p.demand_kNm)),
        ).toBeGreaterThanOrEqual(b[k].margin_kNm - 1e-4);
      }
  });
  it("keeps the skill lap stirrups and stays within the current and node spacing bounds", () => {
    const model = rcColumnDefaults();
    model.detailing.mode = "verify";
    model.detailing.bars.phi = 20;
    model.detailing.bars.phi_i = 20;
    const result = compute(model),
      pos = columnStirrups(model, result);
    expect(pos[0]).toBe(0);
    expect(pos.at(-1)).toBe(model.geometry.l_m);
    for (const mm of result.reinforcement.lap.positions_from_lap_start_mm)
      expect(pos).toContain(mm / 1000);
    for (let i = 1; i < pos.length; i++)
      expect(pos[i] - pos[i - 1]).toBeLessThanOrEqual(
        result.reinforcement.transverse.s_current_cm / 100 + 1e-7,
      );
  });
  it("exports editable CAD entities on millimetre A4 landscape sheets with title blocks", () => {
    for (const [m, result] of [
      [beam, r],
      [column, cr],
    ] as const) {
      const plans = rcPlans(m, result, meta);
      expect(plans.length).toBe(m.kind === "rc-column" ? 2 : 4);
      for (const plan of plans) {
        const dxf = planDxf(plan),
          parsed = new DxfParser().parseSync(dxf)!;
        expect(parsed.header.$INSUNITS).toBe(4);
        expect(parsed.entities.some((e) => e.type === "TEXT")).toBe(true);
        expect(dxf).toContain("A4 Landscape");
        expect(dxf).toContain("ISO_A4_(297.00_x_210.00_MM)");
        expect(dxf).toContain("CaliSigma Structural");
        expect(planTikz(plan)).toContain("\\begin{tikzpicture}");
        expect(planTikz(plan, true)).toContain("\\documentclass{standalone}");
        expect(planTikz(plan)).not.toMatch(/NaN|undefined|Infinity/);
        expect(planTikz(plan)).not.toContain("\\\\");
        expect(
          plan.items.every((item) =>
            item.kind === "line" || item.kind === "polygon"
              ? item.points.every(
                  ([x, y]) => Number.isFinite(x) && Number.isFinite(y),
                )
              : Number.isFinite(item.x) && Number.isFinite(item.y),
          ),
        ).toBe(true);
      }
    }
  });
});
