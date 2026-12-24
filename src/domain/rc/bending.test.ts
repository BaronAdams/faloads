import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults } from "./model";
import { beamBarPath, beamBarSegments, linkPaths } from "./bending";
import { rcPlans, planTikz } from "./plans";
import { planDxf } from "./plan-dxf";
import DxfParser from "dxf-parser";

describe("Physical bends exported without changing centre-line development", () => {
  it("uses inward 135 degree defaults and preserves return segments in both nappes", () => {
    const m = rcBeamDefaults();
    expect(m.detailing.anchorage!.left).toBe("hook135");
    m.analysis.construction = "posed";
    const r = JSON.parse(
      execFileSync("python3", ["public/ec2-engine/bridge.py"], {
        input: JSON.stringify(m),
        encoding: "utf8",
        maxBuffer: 10000000,
      }),
    );
    for (const nappe of ["bottom", "top"] as const) {
      const g = r.bars[0][nappe].groups[0];
      const path = beamBarPath(g, nappe === "bottom", 550, 50);
      const segments = beamBarSegments(r, 0, nappe, g, 550, 50);
      expect(g.end_details.left.shape).toBe("hook135");
      expect(segments[0].points[0]).toEqual(path[0]);
      expect(segments.at(-1)!.points[1]).toEqual(path.at(-1));
      for (let i = 1; i < segments.length; i++)
        expect(segments[i].points[0]).toEqual(segments[i - 1].points[1]);
      const xs = path.map((p) => p[0]);
      expect(Math.min(...xs)).toBeCloseTo(
        g.end_details.left.face_m - g.end_details.left.extension_mm / 1000,
      );
      expect(Math.max(...xs)).toBeCloseTo(
        g.end_details.right.face_m + g.end_details.right.extension_mm / 1000,
      );
    }
    const plans = rcPlans(m, r, {
      project: "135",
      author: "",
      date: "01/01/2026",
    });
    const labels = plans.flatMap((p) =>
      p.items.filter((i) => i.kind === "text").map((i) => i.text),
    );
    expect(labels.some((v) => v.includes("Crochet 135°"))).toBe(true);
    expect(planTikz(plans[0])).not.toMatch(/NaN|undefined|Infinity/);
  });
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
    const detail = plans.find((p) => p.number === "BA-B01")!;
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
