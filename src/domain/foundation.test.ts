import { expect, it } from "vitest";
import { design, foundationDefaults, foundationSchema } from "./foundation";
import { tension } from "../../.agents/skills/ec2-semelle/scripts/steel";
import { predimDefaults, predimSchema } from "./predim";
import { reportSteps, buildCalculationReport } from "./report";
import { latexSvg } from "../lib/report-pdf";
const g = { ...foundationDefaults(), net: 800 };
it("Cerema 2015 tableaux 38 et 41 · bande de 1 m, poids déduit des efforts à la base", () => {
  const { geo } = design(
    {
      ...g,
      B: 3,
      h: 0.4,
      q0: 18,
      ultimate: 1110 - 40.5,
      service: 830 - 30,
      sustained: 610 - 30,
    },
    true,
    "C25/30",
  );
  expect(geo.rows.map((r) => r.V)).toEqual([1110, 830, 610]);
  expect(geo.rows.map((r) => (r.capacity / 1000).toFixed(2))).toEqual([
    "1.48",
    "0.92",
    "0.92",
  ]);
  expect(geo.rows.every((r) => r.ok)).toBe(true);
});
it("Paillé pp. 640–641 · efforts des deux lits", () => {
  expect(tension(4514, 2.6, 0.6, 0.65) / 1000).toBeCloseTo(1.76, 2);
  expect(tension(4514, 2.6, 0.6, 0.63) / 1000).toBeCloseTo(1.82, 2);
});
it("bloque le BA si portance, géométrie ou hypothèses incompatibles", () => {
  for (const change of [
    { net: 0 },
    { net: 100 },
    { B: 0.35 },
    { mu: 25 },
    { H: 90 },
    { ultimate: 0 },
    { h: 0.1 },
  ]) {
    expect(design({ ...g, ...change }, false, "C25/30").rc).toBeUndefined();
  }
  expect(foundationSchema.safeParse({ ...g, net: -1 }).success).toBe(false);
});
it("pression équivalente, excentrement et glissement", () => {
  const geo = design(
    { ...g, soilMode: "pmt", equivalent: 990, factor: 0.86 },
    false,
    "C25/30",
  ).geo;
  expect(geo.net).toBeCloseTo(851.4);
  const r = design(
    { ...g, mu: 377, H: 300, delta: 30, favorable: 500 },
    false,
    "C25/30",
  ).geo;
  expect(r.rows[0].effective).toBeCloseTo(2);
  expect(r.rows[0].ok).toBe(false);
  expect(r.friction).toBeCloseTo(238.57, 2);
  expect(r.errors.join(" ")).toMatch(/Glissement/);
});
it("nappes décalées, quantités et contour critique", () => {
  const { rc } = design(g, false, "C25/30");
  expect(rc!.axes[0].d).toBeCloseTo(0.344);
  expect(rc!.axes[1].d).toBeCloseTo(0.332);
  for (const a of rc!.axes)
    expect(a.provided).toBeGreaterThanOrEqual(Math.max(a.minimum, a.demand));
  const p = rc!.punch!;
  const ratio = (r: number) =>
    (r * (4 - 0.35 ** 2 - 1.4 * r - Math.PI * r * r)) / (1.4 + 2 * Math.PI * r);
  for (let i = 0; i <= 676; i++)
    expect(ratio(p.r)).toBeGreaterThanOrEqual(ratio(i / 1000) - 1e-10);
  expect(design({ ...g, h: 0.6 }, false, "C25/30").rc!.punch!.complete).toBe(
    false,
  );
  expect(design({ ...g, B: 3 }, true, "C25/30").rc!.axes).toHaveLength(1);
});
it("conserve les anciens dossiers et génère les formules détaillées", () => {
  const data = { ...predimDefaults("footing"), foundation: g };
  const old = predimSchema.parse({ ...data, foundation: undefined });
  expect(reportSteps("footing", old).map((s) => s.id)).toContain("depth");
  const p = {
    type: "footing" as const,
    id: "s",
    name: "S",
    data,
    updatedAt: new Date().toISOString(),
  };
  const note = buildCalculationReport(p, {
    bearing: "full",
    bars: "full",
    checks: "full",
  });
  expect(note.sections.map((s) => s.id)).toEqual(["bearing", "bars", "checks"]);
  for (const b of note.sections.flatMap((s) => s.blocks))
    if (b.kind === "formula")
      expect(latexSvg(b.latex).svg).not.toContain("merror");
});
it("Cerema tableau 36 · Ménard utilise la longueur réelle et bloque au dépassement", () => {
  const data = {
    ...g,
    B: 3,
    run: 15,
    sustained: 87,
    initial: 16,
    settlement: true,
    Ec: 6,
    Ed: 9,
    alpha: 0.5,
    allowable: 1,
  };
  const result = design(data, true, "C25/30");
  expect(result.settlement?.total).toBeCloseTo(2, 1);
  expect(result.rc).toBeUndefined();
  expect(design({ ...data, allowable: 10 }, true, "C25/30").rc).toBeDefined();
});
