import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults, rcModelSchema } from "./model";
import { steelBars, steelName, visibleCheck } from "./presentation";
import { rcPlans } from "./plans";
import { buildRCReport } from "./report";

describe("Real reinforcement and displayed engineering units", () => {
  it("converts steel, lengths and spacings without mutating engine values", () => {
    const cases = [
      ["Acier suffisant", "mm²", 1119.192, 11.19192, "cm²"],
      ["Asw/s", "mm²/mm", 0.5, 5, "cm²/m"],
      ["Hauteur utile", "mm", 543, 0.543, "m"],
      ["Espacement des cadres", "mm", 125, 12.5, "cm"],
      ["Diamètre minimal des cadres", "mm", 8, 8, "mm"],
      ["Enrobage nominal", "mm", 35, 35, "mm"],
    ] as const;
    for (const [name, unit, value, expected, resultUnit] of cases) {
      const original = {
        name,
        unit,
        value,
        limit: [value, value * 2],
        ok: true,
      };
      const displayed = visibleCheck(original);
      expect(displayed.value).toBeCloseTo(expected, 7);
      expect(displayed.limit[1]).toBeCloseTo(expected * 2, 7);
      expect(displayed.unit).toBe(resultUnit);
      expect(original.value).toBe(value);
    }
  });
  it("keeps old single-diameter projects importable and validates disposition limits", () => {
    const m = rcBeamDefaults();
    delete m.detailing.bar_selection;
    delete m.detailing.allowed_diameters;
    delete m.detailing.montage_phi_mm;
    expect(rcModelSchema.safeParse(m).success).toBe(true);
    m.detailing.max_bars_per_layer = 1;
    expect(rcModelSchema.safeParse(m).success).toBe(false);
  });
  it("uses actual mixed bars in section cuts, nomenclatures and notes", () => {
    const m = rcBeamDefaults();
    m.analysis.construction = "posed";
    m.detailing.bar_selection = "selected";
    m.detailing.allowed_diameters = [20, 25];
    m.spans[0].g_kN_m = 40;
    const result = JSON.parse(
      execFileSync("python3", ["public/ec2-engine/bridge.py"], {
        input: JSON.stringify(m),
        encoding: "utf8",
        maxBuffer: 10000000,
      }),
    );
    const tension = result.spans[0].tension;
    expect(tension.mixed).toBe(true);
    expect(steelName(tension)).toMatch(/HA20 \+ .*HA25/);
    expect(new Set(steelBars(tension).map((b) => b.phi_mm))).toEqual(
      new Set([20, 25]),
    );
    const plans = rcPlans(m, result, {
      project: "Poutre mixte",
      author: "",
      date: "04/12/2026",
    });
    const radii = plans[0].items
      .filter((p) => p.kind === "circle" && p.layer === "TENSION")
      .map((p) => (p.kind === "circle" ? p.r : 0));
    expect(new Set(radii).size).toBe(2);
    const report = buildRCReport(
      {
        id: "beam",
        type: "beam-size",
        name: "Poutre mixte",
        data: m,
        updatedAt: "",
      },
      m,
      result,
      { longitudinal: "full", transverse: "full", checks: "full" },
      "",
      "2026-12-04T12:00:00Z",
    );
    const tables = report.sections
      .flatMap((s) => s.blocks)
      .filter((b) => b.kind === "table");
    expect(
      tables.some(
        (t) => t.headers.includes("d (m)") && t.headers.includes("z (m)"),
      ),
    ).toBe(true);
    expect(
      tables.some((t) =>
        t.rows.some((row) => row.includes(steelName(tension))),
      ),
    ).toBe(true);
    expect(tables.some((t) => t.headers.includes("As réel (cm²)"))).toBe(true);
    expect(JSON.stringify(report)).not.toMatch(
      /\(mm²\)|lbd \(mm\)|Pas \(mm\)|d \(mm\)/,
    );
  });
});
