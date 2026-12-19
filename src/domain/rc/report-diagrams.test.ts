import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults } from "./model";
import {
  envelopeStations,
  strategicStations,
  beamReportDiagrams,
  structuralReportSketch,
} from "./report-diagrams";
import { planTikz } from "./plans";
import { rcCalculationPlans } from "./standard-rc-plan";
import { planDxf } from "./plan-dxf";

it("keeps exact beam extrema even when they are not plotting-grid points", () => {
  const L = 5,
    q = 10,
    Ma = -20,
    Mb = -5,
    x = L / 2 + (Mb - Ma) / (q * L);
  const stations = envelopeStations(L, 0, [{ q: [q], moments: [Ma, Mb] }], "M");
  const peak = strategicStations(stations).find(
    (p) => Math.abs(p.x - x) < 1e-10,
  )!;
  expect(peak).toBeTruthy();
  expect(peak.hi).toBeCloseTo(
    (q * x * (L - x)) / 2 + Ma + ((Mb - Ma) * x) / L,
    10,
  );
  expect(stations[0].hi).toBe(Ma);
  expect(stations.at(-1)!.lo).toBe(Mb);
  const shear = envelopeStations(L, 0, [{ q: [q], moments: [Ma, Mb] }], "V");
  expect(shear[0].hi - shear.at(-1)!.lo).toBeCloseTo(q * L, 10);
});
it("draws continuous distributed loading, filled envelope areas, axes and strategic values", () => {
  const m = rcBeamDefaults();
  m.analysis.construction = "posed";
  const r = JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 25e6,
    }),
  );
  const sketch = structuralReportSketch(m, r);
  expect(sketch).toContain('data-distributed-load="0"');
  expect(sketch).toContain('x1="40.00" y1="66.00" x2="660.00" y2="66.00"');
  const graphs = beamReportDiagrams(r);
  expect(graphs.filter((b) => b.kind === "svg")).toHaveLength(3);
  for (const graph of graphs) {
    if (graph.kind === "svg") {
      expect(graph.svg).toContain('data-diagram-fill="hi"');
      expect(graph.svg).toContain("data-critical-value=");
      expect(graph.svg).toContain("x (m)");
      expect(graph.svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  }
  const epure = rcCalculationPlans(m, r, {
    project: "Essai",
    author: "",
    date: "08/12/2026",
  }).find((p) => p.number === "BA-E01")!;
  expect(
    epure.items.some((p) => p.kind === "polygon" && p.layer === "DEMAND_FILL"),
  ).toBe(true);
  const labels = epure.items
    .filter((p) => p.kind === "text")
    .map((p) => p.text)
    .join(" ");
  expect(labels).toContain("Appui 1 : 0.3 m");
  expect(labels).toContain("Appui 2 : 0.3 m");
  expect(labels).toContain("MEd =");
  expect(labels).toContain("MRd =");
  expect(planTikz(epure)).toContain("draw=none");
  expect(planDxf(epure)).toContain("HATCH");
  expect(r.cases[0].moments).toEqual([0, 0]);
});
