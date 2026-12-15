import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { rcWallDefaults, type RCWallModel } from "./wall-model";
import {
  wallPlans,
  wallPlanRectangles,
  wallPlanBoundary,
  wallBarPositions,
} from "./wall-plans";
import { buildWallReport } from "./wall-report";
const meta = {
  project: "Voile du hall",
  author: "Bureau d’études",
  date: "15/12/2026",
};
const compute = (m: RCWallModel) =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
    }),
  );
const multi = JSON.parse(
  readFileSync(
    ".agents/skills/ec2-voile/examples/voile-raidisseurs.json",
    "utf8",
  ),
) as RCWallModel;
it("uses calculated bars on both directions and a separate titled sheet for every stiffener", () => {
  const r = compute(multi),
    plans = wallPlans(multi, r, meta);
  expect(plans.map((p) => p.number)).toEqual([
    "BA-V01",
    "BA-V02",
    "BA-V03",
    "BA-V04",
  ]);
  for (const p of plans) {
    expect(p.width).toBe(297);
    expect(p.height).toBe(210);
    const text = p.items
      .filter((i) => i.kind === "text")
      .map((i) => i.text)
      .join(" ");
    expect(text).toContain(`HA${r.reinforcement.phi_mm} /`);
    expect(text).toContain(`HA${r.reinforcement.horizontalPhi_mm} /`);
    expect(text).toContain(meta.project);
    expect(text).toContain("Ancrages et recouvrements à détailler");
    expect(text).not.toMatch(/ST 20|4.*HA10|2.*HA10|ligatures.*15 cm/);
    for (const item of p.items) {
      const points =
        item.kind === "text" || item.kind === "circle"
          ? [[item.x, item.y]]
          : item.points;
      for (const [x, y] of points) {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(5);
        expect(x).toBeLessThanOrEqual(292);
        expect(y).toBeGreaterThanOrEqual(5);
        expect(y).toBeLessThanOrEqual(205);
      }
    }
  }
});
it("removes internal concrete boundaries at transverse-wall intersections", () => {
  const edges = wallPlanBoundary(wallPlanRectangles(multi));
  for (const r of multi.geometry.stiffeners!)
    for (const y of [-0.1, 0.1]) {
      const internal = edges.filter(
        (e) =>
          Math.abs(e[0][1] - y) < 1e-9 &&
          Math.abs(e[1][1] - y) < 1e-9 &&
          (e[0][0] + e[1][0]) / 2 > r.position_m + 1e-9 &&
          (e[0][0] + e[1][0]) / 2 < r.position_m + r.thickness_m - 1e-9,
      );
      if (
        r.side === "both" ||
        (r.side === "A" && y > 0) ||
        (r.side === "B" && y < 0)
      )
        expect(internal).toEqual([]);
    }
});
it("respects cover and maximum spacing even on a short length", () => {
  for (const [length, axis, spacing] of [
    [5, 0.034, 0.25],
    [0.3, 0.038, 0.17],
    [100, 0.04, 0.05],
  ]) {
    const p = wallBarPositions(length, axis, spacing);
    expect(p[0]).toBeCloseTo(axis);
    expect(p.at(-1)).toBeCloseTo(length - axis);
    expect(Math.max(...p.slice(1).map((v, i) => v - p[i]))).toBeLessThanOrEqual(
      spacing + 1e-10,
    );
  }
});
it("includes selectable real plan sheets in full and plan-only reports, leaving the calculation unchanged", () => {
  const m = rcWallDefaults(),
    r = compute(m),
    project = {
      id: "wall-plan",
      name: meta.project,
      type: "wall" as const,
      data: m,
      updatedAt: "2026-12-15T12:00:00Z",
    };
  const report = buildWallReport(
    project,
    m,
    r,
    { drawing: "full" },
    meta.author,
    project.updatedAt,
  );
  const plans = report.sections
    .flatMap((s) => s.blocks)
    .filter((b) => b.kind === "plan");
  expect(plans).toHaveLength(1);
  expect(report.sections.at(-1)!.id).toBe("reinforcement-plan");
  expect(
    report.sections.flatMap((s) => s.blocks).some((b) => b.kind === "svg"),
  ).toBe(false);
  expect(
    buildWallReport(
      project,
      m,
      r,
      { model: "summary" },
      meta.author,
      project.updatedAt,
    )
      .sections.flatMap((s) => s.blocks)
      .some((b) => b.kind === "plan"),
  ).toBe(false);
});
