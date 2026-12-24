import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { rcColumnDefaults, rcBeamDefaults } from "./model";
import { rcTieDefaults, type RCWallModel } from "./wall-model";
import { rcPlans, type RCPlan } from "./plans";
import { wallPlans, wallReinforcementModel } from "./wall-plans";
import { tiePlans } from "./standard-wall-plan";
import { integerSpacing } from "./standard-plan";
const meta = { project: "Projet", author: "Ingénieur", date: "18/12/2026" };
const calculate = (m: unknown) =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 25e6,
    }),
  );
const labels = (p: RCPlan) =>
  p.items.filter((i) => i.kind === "text").map((i) => i.text);
it("keeps exact calculated pitches when an integer maximum would exceed their limit", () => {
  expect(integerSpacing(0.248, 0.25)).toBe("≤ 25");
  expect(integerSpacing(0.325, 0.325)).toBe("≈ 32,5");
  expect(integerSpacing(0.2 + 1e-12, 0.2)).toBe("≤ 20");
});
it("keeps the measured beam and column quantities on their separate schedule sheet", () => {
  for (const m of [rcColumnDefaults(), rcBeamDefaults()]) {
    if (m.kind === "rc-beam") m.analysis.construction = "posed";
    const r = calculate(m),
      before = JSON.stringify(r),
      p = rcPlans(m, r, meta),
      pair = p.slice(0, 2);
    expect(JSON.stringify(r)).toBe(before);
    expect(
      pair.every(
        (p) => p.width === 297 && p.height === 210 && p.footer === "embedded",
      ),
    ).toBe(true);
    expect(
      pair[0].items.some(
        (i) => i.kind === "circle" && i.filled && i.layer === "TEXT",
      ),
    ).toBe(true);
    expect(labels(pair[0])).not.toContain("Nomenclature");
    expect(labels(pair[1])).toContain("Nomenclature");
    expect(
      pair[0].items.some(
        (i) => i.kind === "circle" && i.layer === "TEXT" && i.r >= 2.5,
      ),
    ).toBe(true);
    if (m.kind === "rc-column")
      expect(labels(pair[1])).toContain(
        `${r.reinforcement.layout.n} HA${r.reinforcement.layout.phi}`,
      );
    else
      for (const nappe of ["bottom", "top"])
        for (const g of r.bars[0][nappe].groups)
          expect(labels(pair[1])).toContain(`${g.count} HA${g.phi_mm}`);
  }
});
it("counts wall bars by element and omits ligature wire from HA schedules and mass", () => {
  const m = JSON.parse(
      readFileSync("docs/voiles-T-et-U/VU-01.json", "utf8"),
    ) as RCWallModel,
    r = calculate(m),
    p = wallPlans(m, r, meta),
    cage = wallReinforcementModel(m, r),
    text = labels(p[1]);
  expect(p).toHaveLength(2);
  for (const mark of ["V", "H", "U"]) {
    const bars = cage.steel.filter((b) => b.element === 0 && b.mark === mark);
    expect(text).toContain(`${bars.length} HA${bars[0].phi}`);
  }
  const u = cage.steel.filter((b) => b.element !== 0 && b.mark === "U");
  expect(text).toContain(`${u.length} HA${u[0].phi}`);
  expect(text).not.toContain("L");
  expect(text).not.toContain("R1L");
  expect(
    labels(p[0]).some((s) => s.includes("Ligatures aux croisements")),
  ).toBe(true);
});
it("does not invent tie confinement quantities or cut lengths", () => {
  const m = rcTieDefaults(),
    r = calculate(m),
    p = tiePlans(m, r, meta);
  expect(p).toHaveLength(2);
  const text = labels(p[1]);
  expect(text).toContain(`${r.reinforcement.n} HA${r.reinforcement.phi_mm}`);
  expect(text).toContain(`HA${m.detailing.linkPhi_mm} · à définir`);
  expect(text).toContain("À définir");
  expect(text.some((s) => s.startsWith("Masse partielle"))).toBe(true);
});

it("wraps custom sheet identities through the same title-block layout", () => {
  const m = rcColumnDefaults(),
    r = calculate(m);
  m.documentation = {
    titleBlock: {
      sheets: {
        "BA-P01": {
          number: "PLAN-" + "1234567890".repeat(3),
          title:
            "Disposition des armatures et contrôle des détails de construction ".repeat(
              2,
            ),
        },
      },
    },
  };
  const p = rcPlans(m, r, meta)[0];
  expect(p.title).toContain("Disposition des armatures");
  const titleLabels = p.items.filter(
    (i) => i.kind === "text" && i.x === 63 && i.y > 185 && i.y < 192,
  );
  expect(titleLabels.length).toBeGreaterThan(1);
  expect(titleLabels.length).toBeLessThanOrEqual(2);
  expect(
    p.items.filter((i) => i.kind === "text").every((i) => i.text.length < 120),
  ).toBe(true);
});
