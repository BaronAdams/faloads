import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  wallPlans,
  wallReinforcementModel,
  wallTransverseDetail,
  wallPlanRectangles,
  wallDistributionGroups,
} from "./wall-plans";
import {
  retainingReinforcementPlan,
  retainingReinforcementModel,
  retainingDistributionData,
} from "../retaining/plan";
import {
  orthoViews,
  projectPoint,
  pathsForView,
  type OrthographicModel,
} from "./orthographic-plan";
import { barDistribution, planNumber } from "./distribution-plan";
import { transverseRules } from "./transverse-details";
import type { RCPlan } from "./plans";
import type { RCWallModel } from "./wall-model";
import type { RetainingModel } from "../retaining/model";
const meta = {
  project: "Plan coordonné",
  author: "CaliSigma",
  date: "16/12/2026",
};
const calculate = (m: unknown) =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
    }),
  );
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
function check(cage: OrthographicModel, plan: RCPlan) {
  const labels = plan.items
    .filter((i) => i.kind === "text")
    .map((i) => i.text)
    .join(" ");
  expect(labels).toContain("schématique");
  expect(labels).toContain("HA");
  if (plan.number === "MS-01") {
    expect(labels).toContain("PROFIL TRANSVERSAL");
    expect(labels).toContain("SEMELLE · ACIERS INFÉRIEURS");
    expect(labels).toContain("SEMELLE · ACIERS SUPÉRIEURS");
    expect(labels).toContain("Attentes A1 / A2");
    expect(labels).not.toMatch(/VUE EN PLAN|voile coupé/);
  } else expect(labels).toContain("COUPE HORIZONTALE");
  expect(labels).not.toMatch(/BA-VD|MS-02|Module /);
  expect(labels).toContain(
    "L = " +
      Number(cage.bounds.length.toFixed(3)).toLocaleString("fr-FR") +
      " m",
  );
  for (const path of cage.steel)
    for (const [x, y, z] of path.points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(cage.bounds.length);
      expect(y).toBeGreaterThanOrEqual(cage.bounds.ymin);
      expect(y).toBeLessThanOrEqual(cage.bounds.ymax);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(cage.bounds.height);
    }
  for (const mark of [
    "U",
    "L",
    ...(cage.steel.some((p) => p.mark === "E") ? ["E"] : []),
    ...(cage.steel.some((p) => p.mark === "C") ? ["C"] : []),
  ]) {
    const bars = cage.steel.filter((p) => p.mark === mark);
    expect(bars.length).toBeGreaterThan(0);
    for (const view of orthoViews)
      expect(
        bars.some((p) => {
          const points = p.points.map((q) => projectPoint(q, view));
          return points.some(
            (q) => Math.hypot(q[0] - points[0][0], q[1] - points[0][1]) > 1e-6,
          );
        }),
      ).toBe(true);
  }
  for (const item of plan.items)
    for (const [x, y] of item.kind === "text" || item.kind === "circle"
      ? [[item.x, item.y]]
      : item.points) {
      expect(x).toBeGreaterThanOrEqual(5);
      expect(x).toBeLessThanOrEqual(292);
      expect(y).toBeGreaterThanOrEqual(5);
      expect(y).toBeLessThanOrEqual(205);
    }
}
function evidence(name: string, plan: RCPlan) {
  const dir = process.env.PLAN_EVIDENCE_OUTPUT;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, name + ".json"), JSON.stringify(plan));
  }
}
for (const name of ["VT-01", "VU-01"])
  it(`${name}: the complete cage is projected with all stiffeners`, () => {
    const m = json(`docs/voiles-T-et-U/${name}.json`) as RCWallModel,
      r = calculate(m);
    const cage = wallReinforcementModel(m, r),
      plans = wallPlans(m, r, meta);
    expect(plans).toHaveLength(2);
    check(cage, plans[0]);
    wallPlanRectangles(m)
      .slice(1)
      .forEach((q, i) => {
        const bars = cage.steel.filter((p) => p.mark === `R${i + 1}V`);
        expect(bars.length).toBeGreaterThan(2);
        expect(
          Math.max(...bars.flatMap((p) => p.points.map((q) => q[2]))),
        ).toBeLessThan(m.geometry.height_m);
        expect(
          Math.max(...bars.flatMap((p) => p.points.map((p) => p[1]))),
        ).toBeGreaterThan(q.y + q.h - 0.1);
      });
    evidence(name, plans[0]);
  });
it("dense wall: keeps conditional pins/frames physically in all views without validating open checks", () => {
  const m = json("tools/fixtures/wall-dense-plan.json") as RCWallModel,
    r = calculate(m),
    spec = wallTransverseDetail(m, r),
    rule = transverseRules(spec);
  expect(spec.required && spec.dense).toBe(true);
  expect(r.checks.some((c: any) => !c.ok && c.name.includes("Épingles"))).toBe(
    true,
  );
  const cage = wallReinforcementModel(m, r),
    plan = wallPlans(m, r, meta)[0];
  check(cage, plan);
  const frames = cage.steel
    .filter((p) => p.mark === "C")
    .map((p) => p.points[0][2])
    .sort((a, b) => a - b);
  for (let i = 1; i < frames.length; i++)
    expect(frames[i] - frames[i - 1]).toBeLessThanOrEqual(rule.sy + 1e-9);
  const verticals = cage.steel.filter((p) => p.mark === "V");
  for (const pin of cage.steel.filter((p) => p.mark === "E"))
    expect(
      verticals.some((p) => Math.abs(p.points[0][0] - pin.points[1][0]) < 1e-9),
    ).toBe(true);
  evidence("wall-dense", plan);
});
for (const type of ["t", "l", "gravity", "counterfort"] as const)
  it(`${type}: full-length retaining wall, two footing layers and complete ribs`, () => {
    const m = json("tools/fixtures/retaining-example.json")
      .data as RetainingModel;
    m.geometry.type = type;
    if (type === "l") Object.assign(m.geometry, { toe: 0, heel: 3.1 });
    if (type === "gravity")
      Object.assign(m.geometry, { stem: 1.3, top: 0.5, toe: 0.5, heel: 0.8 });
    const r = calculate(m);
    expect(r.geo.ok).toBe(true);
    const cage = retainingReinforcementModel(m, r),
      plan = retainingReinforcementPlan(
        m,
        r,
        meta.project,
        meta.author,
        "2026-12-16T12:00:00Z",
      );
    check(cage, plan);
    expect(cage.steel.some((p) => p.mark === "4")).toBe(true);
    expect(cage.steel.some((p) => p.mark === "4a")).toBe(true);
    if (type === "counterfort") {
      const ribBars = cage.steel.filter((p) => p.mark === "R");
      expect(ribBars.length).toBeGreaterThan(4);
      expect(ribBars.every((p) => p.dash)).toBe(true);
      expect(
        Math.max(...ribBars.flatMap((p) => p.points.map((q) => q[0]))),
      ).toBeGreaterThan(m.geometry.length - m.geometry.spacing);
    }
    evidence(`retaining-${type}`, plan);
  });
it("retaining wall with required pins: no detached symbol page", () => {
  const m = json("tools/fixtures/retaining-example.json")
    .data as RetainingModel;
  m.detailing.phi = 32;
  const r = calculate(m),
    cage = retainingReinforcementModel(m, r),
    plan = retainingReinforcementPlan(
      m,
      r,
      meta.project,
      meta.author,
      "2026-12-16T12:00:00Z",
    );
  expect(cage.steel.some((p) => p.mark === "E")).toBe(true);
  check(cage, plan);
  evidence("retaining-pins", plan);
});

it("gravity plan cuts the inclined stem at a declared level and retains both foundation cages", () => {
  const m = json("tools/fixtures/retaining-example.json")
    .data as RetainingModel;
  Object.assign(m.geometry, {
    type: "gravity",
    stem: 1.3,
    top: 0.5,
    toe: 0.5,
    heel: 0.8,
  });
  const r = calculate(m),
    cage = retainingReinforcementModel(m, r),
    visible = pathsForView(cage, "plan");
  const horizontal = visible.filter((p) => p.mark === "H");
  expect(horizontal).toHaveLength(2);
  expect(cage.steel.filter((p) => p.mark === "H").length).toBeGreaterThan(
    horizontal.length,
  );
  for (const bar of visible.filter((p) => p.mark === "1" || p.mark === "2")) {
    expect(bar.points).toHaveLength(1);
    expect(bar.points[0][2]).toBe(cage.planCut!.z);
  }
  for (const mark of ["3", "3a", "4", "4a", "3H", "4H"]) {
    expect(visible.filter((p) => p.mark === mark)).toEqual(
      cage.steel.filter((p) => p.mark === mark),
    );
  }
  const plan = retainingReinforcementPlan(
    m,
    r,
    meta.project,
    meta.author,
    "2026-12-16T12:00:00Z",
  );
  for (const mark of ["3H filants", "4H filants"])
    expect(
      plan.items.filter((i) => i.kind === "text" && i.text.startsWith(mark)),
    ).toHaveLength(2);
  for (const item of plan.items)
    if (item.kind === "text" && item.x === 207 && item.y >= 121)
      expect(item.y + item.size / 2).toBeLessThan(174);
});

it("distribution counts respect the physical endpoints and maximum pitch", () => {
  const d = barDistribution(5.042, 0.039, 0.2);
  expect(d.count).toBe(26);
  expect(d.pitch).toBeCloseTo(0.19856);
  expect((d.count - 1) * d.pitch + 2 * d.start).toBeCloseTo(5.042);
  expect(barDistribution(0.05, 0.056, 0.2).count).toBe(1);
});
it("1000 m retaining wall has bounded drawings and exact per-face/zone counts", () => {
  const m = json("tools/fixtures/retaining-example.json")
    .data as RetainingModel;
  const short = retainingReinforcementPlan(
    m,
    calculate(m),
    meta.project,
    meta.author,
    "2026-12-16",
  );
  m.geometry.length = 1000;
  const r = calculate(m),
    data = retainingDistributionData(m, r),
    p = retainingReinforcementPlan(
      m,
      r,
      meta.project,
      meta.author,
      "2026-12-16",
    );
  expect(data.primary.count).toBe(Math.ceil((1000 - 2 * data.axis) / 0.2) + 1);
  expect(p.items.length).toBeLessThan(short.items.length + 10);
  const labels = p.items
    .filter((i) => i.kind === "text")
    .map((i) => i.text)
    .join(" ");
  expect(labels).toContain(`${data.primary.count} HA${data.primary.phi}`);
  for (const z of data.zones) {
    expect(labels).toContain(`${z.lower.count} HA${z.lower.phi}`);
    expect(labels).toContain(`${z.upper.count} HA${z.upper.phi}`);
  }
  evidence("retaining-1000m", p);
});
it("identical stiffeners share one plate; different local arrangements get their own plate", () => {
  const m = json(
      ".agents/skills/ec2-voile/examples/voile-raidisseurs.json",
    ) as RCWallModel,
    r = calculate(m),
    g = wallDistributionGroups(m, r),
    p = wallPlans(m, r, meta);
  expect(g.groups.map((g) => g.ids)).toEqual([[1, 2], [3]]);
  expect(p).toHaveLength(4);
  evidence("wall-stiffeners-shared", p[0]);
  evidence("wall-stiffener-distinct", p[2]);
  const u = json("docs/voiles-T-et-U/VU-01.json") as RCWallModel;
  expect(
    wallDistributionGroups(u, calculate(u)).groups.map((g) => g.ids),
  ).toEqual([[1, 2]]);
});

it("junction markers leave the spacing annotations unobstructed", () => {
  const m = json("docs/voiles-T-et-U/VU-01.json") as RCWallModel;
  const p = wallPlans(m, calculate(m), meta)[0];
  const annotations = p.items.filter(
    (i) => i.kind === "text" && /^e [≤≈]/.test(i.text),
  );
  const junctions = p.items.filter(
    (i) => i.kind === "line" && i.dash && i.points.length === 3,
  );
  expect(junctions.length).toBeGreaterThan(0);
  for (const line of junctions)
    if (line.kind === "line")
      for (const point of line.points)
        for (const text of annotations)
          if (text.kind === "text")
            expect(Math.abs(point[1] - text.y)).toBeGreaterThan(text.size);
});

it("PDF numbers retain French grouping with TeX-compatible spaces", () => {
  expect(planNumber(1000)).toBe("1 000");
  expect(planNumber(25.75)).toBe("25,75");
});

it("BA wall plates omit altitude labels; retaining plates label z with units", () => {
  const m = json("docs/voiles-T-et-U/VU-01.json") as RCWallModel;
  for (const p of wallPlans(m, calculate(m), meta)) {
    const labels = p.items.filter((i) => i.kind === "text").map((i) => i.text);
    expect(labels.some((t) => /^z(?:\s|=)/.test(t))).toBe(false);
  }
  const rmodel = json("tools/fixtures/retaining-example.json")
    .data as RetainingModel;
  const p = retainingReinforcementPlan(
    rmodel,
    calculate(rmodel),
    meta.project,
    meta.author,
    "2026-12-16",
  );
  const labels = p.items.filter((i) => i.kind === "text").map((i) => i.text);
  expect(labels).toContain("z = 0 m");
  expect(labels.filter((t) => /^z = .* m$/.test(t))).toHaveLength(4);
});
it("all plates keep a medium rectangle and a separate perpendicular double arrow for H", () => {
  const wall = json("docs/voiles-T-et-U/VU-01.json") as RCWallModel;
  const retaining = json("tools/fixtures/retaining-example.json")
    .data as RetainingModel;
  const plans = [
    ...wallPlans(wall, calculate(wall), meta).filter(
      (p) => !p.number.endsWith("-N"),
    ),
    retainingReinforcementPlan(
      retaining,
      calculate(retaining),
      meta.project,
      meta.author,
      "2026-12-16",
    ),
  ];
  for (const plan of plans) {
    const rects = plan.items.filter(
      (i) =>
        i.kind === "line" &&
        i.layer === "CONCRETE" &&
        i.points.length === 5 &&
        Math.min(...i.points.map((p) => p[1])) >= 35 &&
        Math.min(...i.points.map((p) => p[1])) <= 44 &&
        Math.max(...i.points.map((p) => p[1])) -
          Math.min(...i.points.map((p) => p[1])) >=
          40 &&
        Math.max(...i.points.map((p) => p[1])) <= 94,
    );
    expect(rects.length).toBeGreaterThan(0);
    for (const r of rects)
      if (r.kind === "line") {
        const right = Math.max(...r.points.map((p) => p[0])),
          left = Math.min(...r.points.map((p) => p[0]));
        expect(right - left).toBeLessThanOrEqual(125);
        const bracket = plan.items.find(
          (i) =>
            i.kind === "line" &&
            i.layer === "COMPRESSION" &&
            i.points.length === 2 &&
            i.points[0][0] === i.points[1][0] &&
            i.points[0][0] > right &&
            i.points[0][0] < right + 12 &&
            Math.abs(i.points[1][1] - i.points[0][1]) > 20,
        );
        expect(bracket).toBeDefined();
        if (bracket?.kind === "line")
          for (const end of bracket.points)
            expect(
              plan.items.some(
                (i) =>
                  i.kind === "line" &&
                  i.layer === "COMPRESSION" &&
                  i.points.length === 3 &&
                  i.points[1][0] === end[0] &&
                  i.points[1][1] === end[1],
              ),
            ).toBe(true);
      }
  }
});
