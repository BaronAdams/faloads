import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { rcWallDefaults, type RCWallModel } from "./wall-model";
import {
  wallPlans,
  wallReinforcementModel,
  wallPlanRectangles,
  wallPlanBoundary,
  wallBarPositions,
  wallTiePositions,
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
it("uses one complete coordinated sheet for the wall and every stiffener", () => {
  const r = compute(multi),
    plans = wallPlans(multi, r, meta);
  expect(plans.map((p) => p.number)).toEqual([
    "BA-VE",
    "BA-VE-N",
    "BA-VR02",
    "BA-VR02-N",
  ]);
  for (const p of plans.filter((p) => !p.number.endsWith("-N"))) {
    expect(p.width).toBe(297);
    expect(p.height).toBe(210);
    const text = p.items
      .filter((i) => i.kind === "text")
      .map((i) => i.text)
      .join(" ");
    expect(text).toContain(`HA${r.reinforcement.phi_mm}`);
    expect(text).toContain(`HA${r.reinforcement.horizontalPhi_mm}`);
    expect(text).toContain(meta.project);
    expect(text).toContain("Plan non libéré pour exécution");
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
  expect(plans).toHaveLength(2);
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

for (const [file, n] of [
  ["VT-01", 1],
  ["VU-01", 2],
] as const)
  it(`${file}: shows the complete section and both directions in the large ensemble plan`, () => {
    const m = JSON.parse(
      readFileSync(`docs/voiles-T-et-U/${file}.json`, "utf8"),
    ) as RCWallModel;
    const rects = wallPlanRectangles(m),
      r = compute(m),
      plans = wallPlans(m, r, meta);
    expect(plans).toHaveLength(2);
    expect(plans[0].number).toBe("BA-VE");
    if (n === 1) {
      expect(rects[1].y).toBe(-0.8);
      expect(rects[1].y + rects[1].h).toBe(0.8);
    } else {
      expect(rects[1].y).toBe(rects[2].y);
      expect(rects[1].x).toBe(0);
      expect(rects[2].x + rects[2].w).toBe(4);
    }
    const plan = plans[0],
      labels = plan.items
        .filter((v) => v.kind === "text")
        .map((v) => v.text)
        .join(" ");
    expect(labels).toContain("sans échelle");
    expect(labels).toContain("R1");
    if (n === 2) {
      expect(labels).toContain("R2");
    }
    expect(
      plan.items.filter((v) => v.kind === "circle" && v.layer === "STEEL")
        .length,
    ).toBeGreaterThan(20);
    for (const title of [
      "VOILE PRINCIPAL",
      "PAR RAIDISSEUR",
      "COUPE HORIZONTALE",
    ])
      expect(labels).toContain(title);
    const cage = wallReinforcementModel(m, r);
    for (let i = 1; i <= n; i++)
      expect(cage.steel.some((p) => p.mark === `R${i}V`)).toBe(true);
    expect(cage.steel.some((p) => p.mark === "U")).toBe(true);
    expect(cage.steel.some((p) => p.mark === "L")).toBe(true);
    expect(cage.steel.filter((p) => p.mark === "VJ").every((p) => p.dash)).toBe(
      true,
    );
  });

it("places transverse ties on real vertical bars while respecting their maximum pitch", () => {
  const bars = wallBarPositions(3.73, 0.039, 0.2),
    ties = wallTiePositions(3.73, 0.039, 0.2, 0.5);
  for (const x of ties) expect(bars).toContain(x);
  for (let i = 1; i < ties.length; i++)
    expect(ties[i] - ties[i - 1]).toBeLessThanOrEqual(0.5);
  expect(ties[0]).toBe(bars[0]);
  expect(ties.at(-1)).toBe(bars.at(-1));
});
