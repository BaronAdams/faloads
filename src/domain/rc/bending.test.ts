import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults } from "./model";
import { beamBarPath, linkPaths } from "./bending";
import { rcPlans, planTikz } from "./plans";
import { planDxf } from "./plan-dxf";
import DxfParser from "dxf-parser";

describe("Physical bends exported without changing centre-line development", () => {
  it("keeps return geometry inside the cage for 90° and 135° links", () => {
    for (const angle of [90, 135] as const) {
      const tail = angle === 135 ? 50 : 80;
      const paths = linkPaths(250, 550, 35, 8, 32, tail, angle);
      for (const path of paths)
        for (const [x, y] of path) {
          expect(x).toBeGreaterThanOrEqual(39 - 1e-8);
          expect(x).toBeLessThanOrEqual(211 + 1e-8);
          expect(y).toBeGreaterThanOrEqual(39 - 1e-8);
          expect(y).toBeLessThanOrEqual(511 + 1e-8);
        }
      for (const path of paths) {
        const last = path.at(-1)!,
          before = path.at(-2)!;
        expect(
          Math.hypot(last[0] - before[0], last[1] - before[1]),
        ).toBeCloseTo(tail, 8);
      }
    }
  });
  it("draws both anchored ends at their real positions and exports an annotated detail", () => {
    const m = rcBeamDefaults();
    m.analysis.construction = "posed";
    m.detailing.anchorage!.left = "bend90";
    m.detailing.anchorage!.right = "bend90";
    const r = JSON.parse(
      execFileSync("python3", ["public/ec2-engine/bridge.py"], {
        input: JSON.stringify(m),
        encoding: "utf8",
        maxBuffer: 10000000,
      }),
    );
    const g = r.bars[0].bottom.groups[0],
      path = beamBarPath(g, true, 550, 50);
    expect(path.length).toBeGreaterThan(40);
    expect(path[0][0]).toBeCloseTo(
      g.end_details.left.face_m - g.end_details.left.extension_mm / 1000,
    );
    expect(path[0][1]).toBeCloseTo(
      550 - g.bars[0].offset_mm - g.end_details.left.rise_mm,
    );
    expect(path.at(-1)![0]).toBeCloseTo(
      g.end_details.right.face_m + g.end_details.right.extension_mm / 1000,
    );
    const plans = rcPlans(m, r, {
      project: "Poutre B1",
      author: "",
      date: "04/12/2026",
    });
    const detail = plans.find((p) => p.number === "BA-A01")!;
    expect(detail).toBeTruthy();
    const labels = detail.items
      .filter((p) => p.kind === "text")
      .map((p) => p.text);
    expect(labels.some((s) => s.includes("Mandrin intérieur"))).toBe(true);
    expect(labels.some((s) => s.includes("Retour droit"))).toBe(true);
    expect(planTikz(detail)).not.toMatch(/NaN|undefined|Infinity/);
    const parsed = new DxfParser().parseSync(planDxf(detail))!;
    expect(
      parsed.entities.filter((e) => e.type === "LINE" && e.layer === "TENSION")
        .length,
    ).toBeGreaterThan(20);
  });
});
