import { describe, it, expect } from "vitest";
import {
  compressionSection,
  hussonSlab,
  hussonBeam,
  limitingRatio,
  preliminaryCentimetres,
  retainingT,
  staircase,
  preliminarySchema,
} from "./preliminary";
import { resolvePreliminary } from "./preliminary-models";
import { rcColumnDefaults, rcBeamDefaults, rcColumnSchema } from "./rc/model";
import { rcWallDefaults, rcWallSchema } from "./rc/wall-model";
import { predimDefaults, predimSchema } from "./predim";
import { foundationBearing } from "./foundation-actions";
import { retainingDefaults } from "./retaining/model";
import { buildCalculationReport, reportSteps } from "./report";
import { latexSvg } from "@/lib/report-pdf";
describe("Published preliminary sizing expressions", () => {
  it("reproduces both 7.16 branches and the service stress correction", () => {
    expect(limitingRatio(25, 0.005)).toBeCloseTo(18.5, 10);
    expect(limitingRatio(25, 0.0025)).toBeCloseTo(42, 10);
    expect(limitingRatio(25, 0.01)).toBeCloseTo(14.75, 10);
    expect(limitingRatio(25, 0.005, 0, 1.3, 155)).toBeCloseTo(48.1, 10);
    expect(() => limitingRatio(25, 0.005, 0.005)).toThrow();
  });
  it("transcribes all six Husson slab cases, preserving strict inequalities", () => {
    for (const [directions, position, divisor] of [
      [1, "isolated", 25],
      [1, "edge", 30],
      [1, "interior", 35],
      [2, "isolated", 30],
      [2, "edge", 30],
      [2, "interior", 35],
    ] as const) {
      const r = hussonSlab(divisor * 0.2, position, directions);
      expect(r.divisor).toBe(divisor);
      expect(r.thickness).toBe(0.21);
    }
  });
  it("uses one uniform beam envelope and support width, not the Granju ratio", () => {
    expect(hussonBeam([4.2], 0.3)).toEqual({ height: 0.35, width: 0.3 });
    expect(hussonBeam([3.6, 8, 3.6], 0.25)).toEqual({
      height: 0.45,
      width: 0.25,
    });
  });
  it("iterates the total retaining height including the rounded base", () => {
    const r = retainingT(3);
    expect(r).toEqual({
      width: 1.95,
      stem: 0.3,
      base: 0.3,
      toe: 0.55,
      heel: 1.1,
    });
    expect(r.width).toBeGreaterThanOrEqual(1.15 * (0.2 + 0.45 * (3 + r.base)));
  });
  it("screens slenderness in addition to centred resistance and reacts to height", () => {
    const r = compressionSection({ N: 1000, fck: 25, l0: 3 });
    expect(r.dimension).toBe(0.5);
    expect(preliminaryCentimetres(0.55)).toBe(55);
    expect(preliminaryCentimetres(0.29)).toBe(29);
    expect(() =>
      compressionSection({ N: 1000, fck: 25, l0: 0.5, actualHeight: 0.5 }),
    ).toThrow();
    expect(1000).toBeLessThanOrEqual(r.area * (25 / 1.5 + 0.01 * 400) * 1000);
    expect((Math.sqrt(12) * 3) / r.dimension).toBeLessThanOrEqual(
      10.78 / Math.sqrt(1000 / (((r.area * 25) / 1.5) * 1000)),
    );
    expect(
      compressionSection({ N: 1000, fck: 25, l0: 6 }).dimension,
    ).toBeGreaterThan(r.dimension);
  });
  it("uses horizontal stair projection, slope loads and iterated self weight", () => {
    const input = {
      height: 2.7,
      run: 4.2,
      g: 3,
      q: 2.5,
      fck: 25,
      cover: 30,
      phi: 12,
    };
    const r = staircase(input),
      cos = 4.2 / Math.hypot(4.2, 2.7);
    expect(r.pressure).toBeCloseTo(
      (1.35 * (3 + 25 * r.thickness)) / cos + 1.5 * 2.5,
      10,
    );
    expect(r.moment).toBeCloseTo((r.pressure * 4.2 ** 2) / 8, 10);
    expect((r.thickness - 0.036) * r.ratio).toBeGreaterThanOrEqual(4.2 - 1e-9);
    expect(staircase({ ...input, q: 40 }).thickness).toBeGreaterThan(
      r.thickness,
    );
  });
});
describe("Automatic sizing model lifecycle", () => {
  it("preserves old models and retains proposed values when disabled", () => {
    const original = rcColumnDefaults();
    expect(resolvePreliminary(original).model).toBe(original);
    const proposed = resolvePreliminary({
      ...original,
      preliminary: { enabled: true },
    }).model;
    expect(rcColumnSchema.parse(proposed).preliminary?.enabled).toBe(true);
    const manual = {
      ...proposed,
      preliminary: { enabled: false },
      section: { ...proposed.section, b_cm: 37 },
    };
    expect(resolvePreliminary(manual).model.section.b_cm).toBe(37);
    expect(original.section.b_cm).toBe(40);
  });
  it("updates beam spans, load/height/concrete changes and round-trips settings", () => {
    const m = { ...rcBeamDefaults(), preliminary: { enabled: true } };
    const a = resolvePreliminary(m).model;
    const b = resolvePreliminary({
      ...a,
      spans: a.spans.map((s) => ({ ...s, ln_m: 8 })),
    }).model;
    expect(b.section.h_cm).toBeGreaterThan(a.section.h_cm);
    const c = { ...rcColumnDefaults(), preliminary: { enabled: true } };
    const x = resolvePreliminary(c).model;
    const y = resolvePreliminary({
      ...x,
      geometry: { ...x.geometry, l_m: 6 },
    }).model;
    expect(y.section.b_cm).toBeGreaterThan(x.section.b_cm);
    expect(
      preliminarySchema.parse(JSON.parse(JSON.stringify(m.preliminary))),
    ).toEqual({ enabled: true });
  });
  it("clears the selected section name when automatic sizing takes over", () => {
    const beam = rcBeamDefaults();
    beam.section.presetId = "beam-30-50";
    beam.section.bw_cm = 30;
    beam.section.h_cm = 50;
    const sized = resolvePreliminary({
      ...beam,
      preliminary: { enabled: true },
    }).model;
    expect(sized.section.h_cm).not.toBe(50);
    expect(sized.section.presetId).toBeUndefined();
    expect(beam.section.presetId).toBe("beam-30-50");
  });
  it("invalidates stiffener confirmations after an automatic thickness change", () => {
    const m = { ...rcWallDefaults(), preliminary: { enabled: true } };
    m.geometry.stiffeners = [
      {
        position_m: 0,
        length_m: 1,
        thickness_m: 0.2,
        height_m: 3,
        side: "A",
        connectionConfirmed: true,
        restraintConfirmed: true,
        openings: false,
      },
    ];
    const r = resolvePreliminary(m);
    expect(r.error).toBeUndefined();
    expect(r.model.geometry.stiffeners?.[0].connectionConfirmed).toBe(false);
    expect(rcWallSchema.parse(r.model).preliminary?.enabled).toBe(true);
  });
  it("checks every geotechnical load combination and both physical depths", () => {
    const m = predimDefaults("footing");
    m.preliminary = { enabled: true };
    m.foundation!.net = 1200;
    const r = resolvePreliminary(m);
    expect(r.error).toBeUndefined();
    const f = r.model.foundation!;
    expect(foundationBearing(f, false).allRows.every((row) => row.ok)).toBe(
      true,
    );
    expect(f.h - (f.cover + 1.5 * f.phi) / 1000).toBeGreaterThanOrEqual(
      Math.max(f.B - f.b, f.L - f.l) / 4 - 1e-9,
    );
    expect(predimSchema.parse(r.model).preliminary?.enabled).toBe(true);
    expect(
      resolvePreliminary({ ...m, foundation: { ...m.foundation!, net: 0 } })
        .error,
    ).toMatch(/résistance/);
    expect(
      resolvePreliminary({
        ...m,
        foundation: { ...m.foundation!, actions: undefined, mu: 50 },
      }).error,
    ).toMatch(/centrée/);
  });
  it("does not silently extrapolate a T-wall rule or run an unprovided slab method", () => {
    const m = retainingDefaults();
    m.preliminary = { enabled: true };
    m.geometry.type = "gravity";
    expect(resolvePreliminary(m).error).toMatch(/mur en T/);
    const slab = predimDefaults("slab");
    slab.preliminary = { enabled: true, position: "isolated", directions: 2 };
    slab.length = 6;
    expect(resolvePreliminary(slab, "slab").model.thickness_cm).toBe(21);
    slab.full = false;
    expect(resolvePreliminary(slab, "slab").error).toMatch(/dalles pleines/);
  });
});
it.each(["stairs", "slab"] as const)(
  "exports current %s dimensions and valid equations from automatic data",
  (type) => {
    const m = predimDefaults(type);
    m.preliminary = { enabled: true, position: "isolated", directions: 2 };
    m.length = 6;
    m.thickness_cm = 18; // A stale imported proposal must never enter the report.
    const expected = resolvePreliminary(m, type);
    const p = {
      id: type,
      type,
      name: "Étude de contrôle",
      data: m,
      updatedAt: "2026-12-15T10:00:00Z",
    };
    const report = buildCalculationReport(
      p,
      Object.fromEntries(reportSteps(type, m).map((s) => [s.id, "full"])),
      "Agence",
    );
    const blocks = report.sections.flatMap((s) => s.blocks);
    expect(JSON.stringify(report)).toContain(
      String(expected.model.thickness_cm),
    );
    if (type === "slab")
      expect(
        blocks
          .filter((b) => b.kind === "svg")
          .some((b) => b.svg.includes("e 21 cm")),
      ).toBe(true);
    for (const b of blocks) {
      if (b.kind === "formula")
        expect(latexSvg(b.latex).svg).not.toContain("merror");
      if (b.kind === "calculation")
        for (const v of [b.formula, b.substitution, b.result])
          if (v) expect(latexSvg(v).svg).not.toContain("merror");
    }
    expect(m.thickness_cm).toBe(18);
  },
);
