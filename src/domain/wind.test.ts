import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import {
  windDefaults,
  windPeak,
  windBuilding,
  wallCoefficients,
  windReferenceBands,
  type WindModel,
} from "./wind";
import { descentDefaults, descentWindForces } from "./descent";
import { calculate } from "@/workers/calculation";
import {
  buildingDefaults,
  buildingWind,
  floorWind,
  newFloor,
} from "./building";
import { buildCalculationReport, defaultReportSelection } from "./report";
const configured = (): WindModel => ({
  ...windDefaults(),
  enabled: true,
  country: "Site de référence",
  reference: "Valeur d’exercice, période 50 ans",
  vb0: 24,
  axis: "x",
});
describe("EC1: exposure, pressure and coherent global cases", () => {
  it("reproduces the corrected article example, not its kl typo", () => {
    const w = {
      ...configured(),
      vb0: 22,
      profile: "fr-2014" as const,
      terrain: "IIIb" as const,
      rho: 1.225,
    };
    expect(windPeak(w, 10).qp_kPa).toBeCloseTo(0.4184, 4);
    expect(windPeak({ ...w, cdir: 0.7 }, 10).qp_kPa).toBeCloseTo(0.205, 4);
  });
  it("matches the portable skill across both national profiles", () => {
    for (const profile of ["en", "fr-2014"] as const)
      for (const z of [0, 10, 50, 200]) {
        const w = {
          ...configured(),
          profile,
          terrain: profile === "en" ? ("III" as const) : ("IIIb" as const),
          co: 1.3,
          rho: profile === "en" ? 1.25 : 1.225,
        };
        const script =
          "import importlib.util,json; p=importlib.util.spec_from_file_location('w','.agents/skills/ec1-calcul-au-vent/scripts/vent_ec1.py');m=importlib.util.module_from_spec(p);p.loader.exec_module(m);print(json.dumps(m.peak(24," +
          z +
          ",'" +
          w.terrain +
          "','" +
          profile +
          "',co=1.3)))";
        const p = JSON.parse(
          execFileSync("python3", ["-c", script], { encoding: "utf8" }),
        );
        expect(windPeak(w, z).qp_kPa).toBeCloseTo(p.qp_kPa, 10);
      }
  });
  it("uses area interpolation and h/d interpolation separately", () => {
    expect(wallCoefficients(10, 40).D).toBeCloseTo(0.7);
    expect(wallCoefficients(40, 40).E).toBeCloseTo(-0.5);
    expect(wallCoefficients(200, 40).E).toBeCloseTo(-0.7);
    expect(wallCoefficients(10, 40, 1).D).toBe(1);
    expect(wallCoefficients(10, 40, Math.sqrt(10)).A).toBeCloseTo(-1.3);
  });
  it("integrates reference bands exactly when storeys cross them", () => {
    const w = configured(),
      r = windBuilding(w, 10, 8, [3, 3, 3, 3])!,
      d = r.directions[0],
      c = d.coefficients;
    const expected = d.bands.reduce(
      (s, b) =>
        s +
        (b.top - b.bottom) *
          8 *
          (windPeak(w, b.ze).qp_kPa * c.D - r.peak.qp_kPa * c.E) *
          c.correlation,
      0,
    );
    expect(d.baseShear_kN).toBeCloseTo(expected, 9);
    expect(d.storeys[0].shear_kN).toBeCloseTo(
      d.storeys.reduce((s, v) => s + v.force_kN, 0),
    );
    expect(d.storeys[0].moment_kNm).toBeCloseTo(
      d.storeys.reduce((s, v) => s + v.momentBase_kNm, 0),
    );
    expect(windReferenceBands(30, 8).every((v) => v.top - v.bottom <= 8)).toBe(
      true,
    );
  });
  it("uses the actual global facade area for small buildings", () => {
    const d = windBuilding(configured(), 2, 2, [2])!.directions[0];
    expect(d.coefficients.D).toBeCloseTo(wallCoefficients(2, 2, 4).D);
    expect(d.local.find((l) => l.zone === "D")!.cpe).toBe(0.8);
  });
  it("does not add internal pressure twice to the global resultant", () => {
    const w = configured(),
      a = windBuilding(w, 10, 8, [3, 3])!,
      b = windBuilding(
        {
          ...w,
          internal: "manual",
          cpi: 1,
          internalReference: "Étude des ouvertures",
        },
        10,
        8,
        [3, 3],
      )!;
    expect(a.directions[0].baseShear_kN).toBe(b.directions[0].baseShear_kN);
    expect(a.directions[0].local[0].net_kPa).not.toEqual(
      b.directions[0].local[0].net_kPa,
    );
  });
  it("blocks undefined site, dynamics outside scope, and wrong terrain", () => {
    expect(() =>
      windBuilding({ ...configured(), vb0: null }, 10, 8, [3]),
    ).toThrow(/vitesse/);
    expect(() =>
      windBuilding({ ...configured(), reference: "" }, 10, 8, [3]),
    ).toThrow(/source/);
    expect(() => windBuilding(configured(), 10, 8, [40])).toThrow(/structural/);
    expect(() => windPeak({ ...configured(), terrain: "IIIb" }, 10)).toThrow(
      /profil/,
    );
    expect(() => windPeak(configured(), 201)).toThrow(/200/);
  });
  it("changes forces with vb squared, terrain and orography", () => {
    const w = configured(),
      f = (c: WindModel) =>
        windBuilding(c, 10, 8, [3, 3])!.directions[0].baseShear_kN;
    expect(f({ ...w, vb0: 48 }) / f(w)).toBeCloseTo(4);
    expect(f({ ...w, terrain: "0" })).toBeGreaterThan(
      f({ ...w, terrain: "IV" }),
    );
    expect(f({ ...w, co: 1.3 })).toBeGreaterThan(f(w));
  });
  it("preserves legacy studies but gives new projects explicit wind off", () => {
    const m = descentDefaults("wall-load");
    expect(descentWindForces(m)).toEqual([0, 0]);
    const legacy = { ...m, wind: undefined };
    expect(descentWindForces(legacy)).toBeUndefined();
    expect(buildingDefaults().wind?.enabled).toBe(false);
  });
  it("transmits an explicit share to the wall without changing vertical N", () => {
    const m = descentDefaults("wall-load");
    const off = calculate("descent", { ...m, area: 12 }) as any[];
    m.wind = { ...configured(), wallShare: 0.4 };
    const on = calculate("descent", { ...m, area: 12 }) as any[];
    expect(on.at(-1).nElu).toBe(off.at(-1).nElu);
    const f = descentWindForces(m)!;
    expect(on.at(-1).windElu).toBeCloseTo(1.5 * f.reduce((a, b) => a + b, 0));
  });
  it("recomputes EC1 in notes and exposes cumulative building V/M", () => {
    const m = buildingDefaults();
    m.floors.push(newFloor("R+1"));
    m.wind = configured();
    const w = buildingWind(m)!;
    expect(floorWind(m, 0).shear).toBeCloseTo(
      1.5 * w.directions[0].baseShear_kN,
    );
    const p = {
      id: "wind",
      name: "Vent",
      type: "wall-load" as const,
      updatedAt: new Date().toISOString(),
      data: { ...descentDefaults("wall-load"), wind: configured() },
    };
    const r = buildCalculationReport(p, defaultReportSelection(p.type, p.data));
    const text = JSON.stringify(r.sections.find((s) => s.id === "wind"));
    expect(text).toContain("qp(h)");
    expect(text).not.toContain("0,032");
    expect(text).toContain("M en pied");
  });
});
