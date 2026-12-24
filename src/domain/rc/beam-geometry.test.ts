import { it, expect } from "vitest";
import { rcBeamDefaults } from "./model";
import { beamSpanGeometry, beamReinforcementGeometry } from "./beam-geometry";

it("keeps clear faces and column widths distinct from effective analysis axes", () => {
  const m = rcBeamDefaults();
  m.section.h_cm = 40;
  m.supports[0].width_m = 0.3;
  m.supports[1].width_m = 0.9;
  const s = beamSpanGeometry(m, 0);
  expect(s.length).toBeCloseTo(m.spans[0].ln_m + 0.15 + 0.2);
  expect(s.rightFace - s.leftFace).toBeCloseTo(m.spans[0].ln_m);
  expect(s.rightAxis).not.toBe(s.length);
  expect(s.leftFace - s.leftEdge).toBeCloseTo(0.3);
  expect(s.rightEdge - s.rightFace).toBeCloseTo(0.9);
  const p = beamReinforcementGeometry(m, 120);
  expect(p.spans[0].clearEnd - p.spans[0].clearStart).toBeCloseTo(
    m.spans[0].ln_m * p.scale,
  );
  expect(p.xs[1] - p.xs[0]).toBeCloseTo(
    (m.spans[0].ln_m + 0.15 + 0.45) * p.scale,
  );
  expect(p.spans[0].start + s.leftFace * p.scale).toBeCloseTo(
    p.spans[0].clearStart,
  );
  expect(p.spans[0].end - (s.length - s.rightFace) * p.scale).toBeCloseTo(
    p.spans[0].clearEnd,
  );
  expect(p.depth).toBeCloseTo(0.4 * p.scale);
});

it("keeps a shared physical column on adjacent spans and fits extreme sections", () => {
  const m = rcBeamDefaults();
  m.spans.push({ ...m.spans[0], id: "span2", ln_m: 2 });
  m.supports.push({ ...m.supports[0], id: "support3", width_m: 0.5 });
  m.supports[1].width_m = 0.8;
  const p = beamReinforcementGeometry(m, 100);
  expect(p.spans[1].clearStart - p.spans[0].clearEnd).toBeCloseTo(
    0.8 * p.scale,
  );
  expect(p.xs[1]).toBeCloseTo(
    (p.spans[0].clearEnd + p.spans[1].clearStart) / 2,
  );
  m.section.h_cm = 300;
  const tall = beamReinforcementGeometry(m, 100);
  expect(tall.depth).toBeLessThanOrEqual(100);
  expect(tall.left).toBeGreaterThanOrEqual(80);
  expect(tall.right).toBeLessThanOrEqual(920);
});
