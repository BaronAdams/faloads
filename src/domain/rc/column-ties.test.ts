import { expect, it } from "vitest";
import { columnTiePaths } from "./column-ties";
import { rcColumnDefaults, rcModelSchema } from "./model";
it("wraps required intermediate bar pairs with two inward 135-degree hooks", () => {
  const r = columnTiePaths(500, 500, 35, 8, {
    e_mm: 51,
    k: 5,
    m: 3,
    pins_b: [2],
    pins_h: [2],
  });
  expect(r.supplementary).toHaveLength(2);
  expect(r.angle).toBe(135);
  for (const points of [...r.outer, ...r.supplementary]) {
    expect(points.length).toBeGreaterThan(4);
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(39 - 1e-8);
      expect(x).toBeLessThanOrEqual(461 + 1e-8);
      expect(y).toBeGreaterThanOrEqual(39 - 1e-8);
      expect(y).toBeLessThanOrEqual(461 + 1e-8);
    }
  }
  const pin = r.supplementary[0];
  expect(pin[0][1]).toBeGreaterThan(pin[1][1]);
  expect(pin.at(-1)![1]).toBeLessThan(pin.at(-2)![1]);
  expect(Math.hypot(pin[0][0] - pin[1][0], pin[0][1] - pin[1][1])).toBeCloseTo(
    80,
  );
});
it("retains more than thirty horizontal loads and rejects inverted partial intervals", () => {
  const m = rcColumnDefaults();
  m.loads.actions[0].transverse = Array.from({ length: 35 }, (_, i) => ({
    id: String(i),
    type: "uniform",
    plane: "y",
    z_m: 0,
    F_kN: 0,
    q_kN_m: 1,
    z_start_m: 0.5,
    z_end_m: 2,
  }));
  expect(rcModelSchema.safeParse(m).success).toBe(true);
  m.loads.actions[0].transverse[0].z_end_m = 0.4;
  expect(rcModelSchema.safeParse(m).success).toBe(false);
});

it("preserves existing loads when their eccentricities cannot be shared", async () => {
  const { commonColumnActions } = await import("./column-actions");
  const m = rcColumnDefaults();
  expect(commonColumnActions(m.loads.actions)).toBeTruthy();
  m.loads.actions[0].eccentricity_m.y = 0.02;
  expect(commonColumnActions(m.loads.actions)).toBeNull();
  expect(m.loads.actions[1].eccentricity_m.y).toBe(0);
  m.loads.actions[0].eccentricity_m.y = 0;
  m.loads.actions[0].moments.y.top = 10;
  expect(commonColumnActions(m.loads.actions)).toBeNull();
  m.loads.actions[0].moments.y.top = 0;
  m.loads.actions[0].N_kN = -10;
  expect(commonColumnActions(m.loads.actions)).toBeNull();
});
