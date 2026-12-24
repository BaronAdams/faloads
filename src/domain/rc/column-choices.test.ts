import { expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { rcColumnDefaults, rcModelSchema } from "./model";
const compute = (m: unknown) =>
  JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 25e6,
    }),
  );
it("restricts both rectangular bar diameters to the selected set, with economic even counts", () => {
  const m = rcColumnDefaults();
  m.loads.mode = "direct";
  m.loads.direct.NEd_kN = 500;
  m.loads.self_weight = false;
  m.geometry.l_m = 1.4;
  m.detailing.allowed_diameters = [16, 25];
  m.detailing.phi_l_min_mm = 16;
  m.detailing.phi_l_max_mm = 25;
  const r = compute(m),
    layout = r.reinforcement.layout;
  expect(layout.n % 2).toBe(0);
  expect([16, 25]).toContain(layout.phi);
  expect([16, 25]).toContain(layout.phi_i);
  expect(layout.phi).toBe(16);
  expect(r.final_stage).toBe(1);
  expect(r.cascade.map((s: any) => s.stage)).toEqual([1]);
  expect(r.cascade[0].min_eccentricity_check).toBe(true);
});
it("derives direct moments from the explicitly selected NEd eccentricities", () => {
  const m = rcColumnDefaults();
  m.loads.mode = "direct";
  m.loads.self_weight = false;
  m.loads.direct.NEd_kN = 500;
  m.loads.direct.eccentricity_m = { y: 0.03, z: 0 };
  const r = compute(m);
  const y = r.cases.find((c: any) => c.plane === "y");
  expect(y.M_top ?? y.Mtop ?? y.Mmax).toBeCloseTo(15, 5);
});
it("rejects an empty allowed diameter list without breaking legacy models", () => {
  const m = rcColumnDefaults();
  expect(rcModelSchema.safeParse(m).success).toBe(true);
  m.detailing.allowed_diameters = [];
  expect(rcModelSchema.safeParse(m).success).toBe(false);
});

it("keeps circular reinforcement even and within the selected diameters", () => {
  const m = rcColumnDefaults();
  m.section.type = "circ";
  m.geometry.l_m = 1.4;
  m.loads.mode = "direct";
  m.loads.direct.NEd_kN = 500;
  m.loads.self_weight = false;
  m.detailing.allowed_diameters = [16];
  m.detailing.phi_l_min_mm = 16;
  m.detailing.phi_l_max_mm = 16;
  const r = compute(m);
  expect(r.circular).toBe(true);
  expect(r.longitudinal.phi_l_mm).toBe(16);
  expect(r.longitudinal.n_bars % 2).toBe(0);
});
