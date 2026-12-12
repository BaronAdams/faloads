import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import {
  rcBeamDefaults,
  rcColumnDefaults,
  rcModelSchema,
  newRCAction,
  type RCModel,
} from "./model";
import { buildRCReport } from "./report";
import { defaultReportSelection } from "../report";
import { rcPlans } from "./plans";
import { rcBeamReading } from "./diagram-reading";
import type { RCResult } from "@/lib/rc-engine";
import { latexSvg } from "@/lib/report-pdf";

const compute = (m: RCModel): RCResult =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    }),
  );
const model = rcBeamDefaults();
model.analysis.construction = "posed";
model.shear.method = "standard";
model.supports[0].torsionBlocked = true;
model.torsion = {
  enabled: true,
  nature: "equilibrium",
  justification: "",
  loads: [
    {
      id: "test",
      spanId: model.spans[0].id,
      type: "point",
      x_m: 2,
      g: 8,
      q: 2,
    },
  ],
};
const r = compute(model);
it("persists torsion and refuses missing restraints, unknown spans and invalid concomitant angle", () => {
  const parsed = rcModelSchema.parse(model);
  expect(parsed.kind === "rc-beam" && parsed.torsion).toEqual(model.torsion);
  const n = structuredClone(model);
  n.supports[0].torsionBlocked = false;
  expect(rcModelSchema.safeParse(n).success).toBe(false);
  n.supports[0].torsionBlocked = true;
  n.torsion!.loads[0].spanId = "deleted";
  expect(rcModelSchema.safeParse(n).success).toBe(false);
  n.torsion!.loads[0].spanId = n.spans[0].id;
  n.shear.method = "variable";
  expect(rcModelSchema.safeParse(n).success).toBe(false);
});
it("reads a T diagram with correct kNm quantities and both sides of its discontinuity", () => {
  const [member] = rcBeamReading(model, r, "T", 700, 1, false);
  expect(member.valueLabel).toBe("T max");
  expect(Math.max(...member.points!.map((p) => p.value))).toBeCloseTo(13.8);
  const jump = member.points!.findIndex(
    (p, i, a) =>
      i > 0 && p.station === a[i - 1].station && p.value !== a[i - 1].value,
  );
  expect(jump).toBeGreaterThan(0);
});
it("includes traceable torsion in the note and flags every reinforcement plan", () => {
  const report = buildRCReport(
    {
      id: "t",
      name: "Poutre torsion",
      type: "beam-size",
      data: model,
      updatedAt: "2026-12-12",
    },
    model,
    r,
    defaultReportSelection("beam-size", model),
    "Test",
    "2026-12-12T05:00:00Z",
  );
  const text = JSON.stringify(report);
  expect(text).toContain("Torsion — bielles");
  expect(text).toContain("As,T périphérique");
  expect(text).toContain("ne comprend pas ces compléments");
  expect(text).toContain("Réaction de torsion");
  for (const block of report.sections.flatMap((s) => s.blocks))
    if (block.kind === "formula")
      expect(latexSvg(block.latex).svg).not.toContain("merror");
  const plans = rcPlans(model, r, {
    project: "Test torsion",
    author: "Test",
    date: "12/12/2026",
  });
  expect(
    plans.every((p) =>
      p.items.some((i) => i.kind === "text" && i.text.includes("TORSION :")),
    ),
  ).toBe(true);
});
it("adds a characteristic horizontal wind force to the first-order column moments", () => {
  const c = rcColumnDefaults();
  c.geometry.static_scheme = "console";
  c.geometry.end_conditions = "encastre_libre";
  const wind = newRCAction("W");
  wind.transverse = [
    { id: "h", plane: "y", type: "point", z_m: 3, F_kN: 20, q_kN_m: 0 },
  ];
  c.loads.actions.push(wind);
  expect(rcModelSchema.safeParse(c).success).toBe(true);
  const result = compute(c);
  const d = result.diagrams.find((d: any) => d.name.includes("Vent dominante"));
  expect(d.y[0].M_kNm).toBeCloseTo(90);
  expect(d.y.at(-1).M_kNm).toBeCloseTo(0);
  c.loads.actions.at(-1)!.transverse[0].z_m = 3.1;
  expect(rcModelSchema.safeParse(c).success).toBe(false);
});
