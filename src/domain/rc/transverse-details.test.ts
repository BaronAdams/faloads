import { it, expect } from "vitest";
import {
  transverseRules,
  transversePlan,
  type TransverseDetail,
} from "./transverse-details";
import { wallGeometrySvg } from "./wall-geometry";
import { rcWallDefaults } from "./wall-model";
const spec: TransverseDetail = {
  phi: 6,
  verticalPhi: 20,
  horizontalPhi: 8,
  required: true,
  dense: false,
  thickness: 0.2,
  cover: 30,
  verticalSpacing: 0.2,
  horizontalSpacing: 0.2,
  fck: 25,
  fyk: 500,
};
it("provides at least four pins per square metre and reduces dense-zone pitch", () => {
  const normal = transverseRules(spec);
  expect(normal.sx).toBe(0.4);
  expect(normal.sy).toBe(0.4);
  expect(normal.density).toBeCloseTo(6.25);
  const dense = transverseRules({ ...spec, dense: true });
  expect(dense.sx).toBe(0.2);
  expect(dense.sy).toBeLessThanOrEqual(
    0.6 * Math.min((20 * 20) / 1000, 0.2, 0.4),
  );
  expect(dense.mandrel).toBe(24);
  expect(dense.tail).toBe(75);
  expect(transverseRules({ ...spec, thickness: 0.07 }).fitting).toBe(false);
  expect(
    transverseRules({ ...spec, thickness: 0.15, cover: 50, horizontalPhi: 16 })
      .fitting,
  ).toBe(false);
});
it("distinguishes assembly wire, conditional ties and unverified joint V bars", () => {
  const p = transversePlan(spec, {
    project: "Voile de vérification",
    author: "Agence",
    date: "2026-12-15",
  });
  const text = p.items
    .filter((i) => i.kind === "text")
    .map((i) => i.text)
    .join(" ");
  expect(text).toContain("U · CAVALIERS");
  expect(text).toContain("ÉPINGLES");
  expect(text).toContain("CADRES");
  expect(text).toContain("LIGATURES");
  expect(text).toContain("diamètre et ancrages du nœud à justifier");
  expect(text).toContain("aucune résistance structurelle créditée");
  for (const item of p.items)
    if (item.kind === "line")
      for (const [x, y] of item.points) {
        expect(x).toBeGreaterThanOrEqual(5);
        expect(x).toBeLessThanOrEqual(p.width - 5);
        expect(y).toBeGreaterThanOrEqual(5);
        expect(y).toBeLessThanOrEqual(p.height - 5);
      }
});
it("includes dimensioned plan/elevation and identifies all stiffeners without steel", () => {
  const m = rcWallDefaults();
  m.geometry.stiffeners = [
    {
      position_m: 0,
      length_m: 1.6,
      thickness_m: 0.2,
      height_m: 3,
      side: "both",
      openings: false,
      connectionConfirmed: true,
      restraintConfirmed: false,
    },
  ];
  const svg = wallGeometrySvg(m);
  expect(svg).toContain("VUE EN PLAN");
  expect(svg).toContain("ÉLÉVATION");
  expect(svg).toContain("L = 4 m");
  expect(svg).toContain("H = 3 m");
  expect(svg).toContain("t = 0,2 m");
  expect(svg).toContain("R1");
  expect(svg).not.toMatch(/NaN|Infinity|HA\d/);
});
