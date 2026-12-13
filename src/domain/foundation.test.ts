import { expect, it } from "vitest";
import { design, foundationDefaults, foundationSchema } from "./foundation";
import {
  tension,
  punching,
  steel,
} from "../../.agents/skills/ec2-semelle/scripts/steel";
import { predimDefaults, predimSchema } from "./predim";
import { reportSteps, buildCalculationReport } from "./report";
import { bearing, menard } from "../../.agents/skills/ec7-semelle/scripts/geo";
import { latexSvg } from "../lib/report-pdf";
const g = {
  ...foundationDefaults(),
  net: 800,
  settlementReference: "Rapport G2, tassement vérifié",
  stabilityReference: "Rapport G2, stabilité vérifiée",
  differentialReference:
    "Rapport G2, rotations et tassements différentiels vérifiés",
};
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
  expect(r.rows[0].ok).toBe(true);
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

it("Paillé p.640 · contrôle indépendant au contour et ancrage requis", () => {
  const p = punching(2.6, 2.6, 0.6, 0.6, 0.65, 0.0023, 25, 4600),
    a = p.at(0.45);
  expect(a.inner).toBeCloseTo(2.076172512, 8);
  expect(a.u).toBeCloseTo(5.227433388, 8);
  expect(1.15 * a.stress).toBeCloseTo(1.078718192, 8);
  expect(a.limit).toBeCloseTo(0.980028865, 8);
  expect(1.15 * a.stress).toBeGreaterThan(a.limit);
  const { rc, issues } = design(
    {
      ...g,
      B: 2.6,
      L: 2.6,
      h: 0.7,
      b: 0.6,
      l: 0.6,
      ultimate: 4514,
      net: 4000,
      phi: 20,
      cover: 40,
    },
    false,
    "C25/30",
  );
  expect(rc!.axes[0].anchorage).toBeGreaterThan(rc!.axes[0].available);
  expect(rc!.axes.every((axis) => axis.hook?.verified)).toBe(true);
  expect(issues.join(" ")).toMatch(/Contours coupés/);
});

it("distingue barres droites, crochets vérifiés et crochets sans place", () => {
  const foundation = {
    ...g,
    B: 2.7,
    L: 2.25,
    h: 0.46,
    b: 0.45,
    l: 0.35,
    ultimate: 1080,
    cover: 55,
    phi: 16,
  };
  const result = design(foundation, false, "C25/30");
  expect(result.baIssues).toEqual([]);
  const [B, L] = result.rc!.axes;
  expect(B.anchorage).toBeCloseTo(0.587995, 6);
  expect(B.available).toBeCloseTo(0.54125, 6);
  expect(B.hook).toMatchObject({ verified: true, mandrel: 65, tail: 80 });
  expect(B.hook!.required).toBeCloseTo(133.865714, 5);
  expect(B.hook!.developed).toBeCloseTo(143.617251, 5);
  expect(L).toMatchObject({ straightAnchorageOK: true, hook: null });
  const project = {
    id: "S2",
    type: "footing" as const,
    name: "Semelle",
    updatedAt: "2026-12-13T12:00:00Z",
    data: { ...predimDefaults("footing"), foundation },
  };
  const build = () =>
    buildCalculationReport(project, {
      bars: "full",
      checks: "full",
      "reinforcement-plan": "full",
    }).sections.flatMap((s) => s.blocks);
  const blocks = build();
  const plan = blocks.find((b) => b.kind === "plan");
  const curves = plan?.plan.items.filter(
    (p) => p.kind === "line" && p.points.length >= 20,
  );
  expect(curves).toHaveLength(1);
  expect(curves?.[0].layer).toBe("TENSION");
  expect(plan?.plan.items).toContainEqual(
    expect.objectContaining({
      kind: "text",
      text: expect.stringContaining("2 crochets à 90°"),
    }),
  );
  expect(
    blocks.filter((b) => b.kind === "formula").map((b) => b.latex),
  ).toEqual(
    expect.arrayContaining([
      expect.stringMatching(/Ancrage droit B.*0\.588.*>.*0\.541/),
      expect.stringMatching(/Ancrage droit L.*0\.433.*\\le.*0\.446/),
    ]),
  );
  project.data.foundation = {
    ...foundation,
    ultimate: 1250,
    phi: 20,
    aggregate: 63,
  };
  const failed = design(project.data.foundation, false, "C25/30");
  expect(failed.rc!.axes[0].hook).toMatchObject({ verified: false });
  expect(failed.baIssues).toEqual([expect.stringContaining("aucun crochet")]);
  const failedBlocks = build();
  expect(failedBlocks.some((b) => b.kind === "plan")).toBe(false);
  expect(failedBlocks).toContainEqual(
    expect.objectContaining({
      kind: "table",
      rows: expect.arrayContaining([
        expect.arrayContaining(["Rayon dans le passage libre", "Non vérifié"]),
      ]),
    }),
  );
});
it("Cerema T35 · facteur partiel et qnet par combinaison", () => {
  for (const [net, index, capacity] of [
    [640, 0, 1190.857142857],
    [660, 1, 765.391304348],
    [640, 2, 743.652173913],
  ]) {
    const r = bearing({ ...g, B: 3, L: 1, net, q0: 16 });
    expect(r.rows[index].capacity).toBeCloseTo(capacity, 7);
  }
  expect(menard(2.8, 14, 43, 27, 9.4, 11.3, 0.67)!.total).toBeCloseTo(
    1.378969448,
    8,
  );
  expect(menard(3, 15, 16, 16, 6, 9, 0.5)).toBeNull();
  expect(menard(3, 15, 39, 16, 0, 9, 0.5)).toBeNull();
});
it("Cerema T8/T9 · limitations propres aux trois états limites", () => {
  const base = { ...g, L: 2, net: 10000 };
  const V = [754, 540, 440];
  const pass = bearing({
    ...base,
    mu: 0.4 * V[0],
    ms: 0.49 * V[1],
    mq: (1 / 3) * V[2],
  });
  expect(pass.rows.every((r) => r.ok)).toBe(true);
  const fail = bearing({ ...base, ms: 0.51 * V[1], mq: 0.34 * V[2] });
  expect(fail.rows[1].eccentricOK).toBe(false);
  expect(fail.rows[2].eccentricOK).toBe(false);
  expect(bearing({ ...base, mu: 0.68 * V[0] }).errors.join(" ")).toMatch(
    /B\/3/,
  );
});
it("protection des entrées, enrobage, bloc comprimé et import BAEL", () => {
  for (const f of [
    { ...g, B: NaN },
    { ...g, net: Infinity },
    { ...g, h: -1 },
  ])
    expect(() => design(f, false, "C25/30")).toThrow();
  expect(
    design({ ...g, casting: "soil", cover: 50 }, false, "C25/30").rc,
  ).toBeUndefined();
  expect(
    design({ ...g, casting: "soil", cover: 75 }, false, "C25/30").rc,
  ).toBeDefined();
  expect(
    predimSchema.safeParse({ ...predimDefaults("footing"), code: "bael91" })
      .success,
  ).toBe(false);
  const heavy = design({ ...g, net: 1e5, ultimate: 1e5 }, false, "C20/25");
  expect(heavy.issues.join(" ")).toMatch(/compression du béton/);
  expect(heavy.issues.join(" ")).toMatch(/taux maximal/);
  expect(
    steel(2.4, 2.4, 0.45, 0.4, 0.4, false, 700, 25, 50, 16, 20).axes.every(
      (a) => a.anchorage < a.available,
    ),
  ).toBe(true);
});

it("suspend le BA et le plan quand la géotechnique reste ouverte", () => {
  for (const key of [
    "settlementReference",
    "stabilityReference",
    "differentialReference",
  ] as const) {
    const foundation = { ...g, [key]: "" };
    const result = design(foundation, false, "C25/30");
    expect(result.geotechnicalOK).toBe(false);
    expect(result.rc).toBeUndefined();
    const report = buildCalculationReport(
      {
        id: "x",
        type: "footing",
        name: "Semelle",
        updatedAt: new Date().toISOString(),
        data: { ...predimDefaults("footing"), foundation },
      },
      { "reinforcement-plan": "full" },
    );
    expect(report.sections[0].blocks.every((b) => b.kind !== "plan")).toBe(
      true,
    );
  }
});

it("inverse l’excentrement selon le signe du moment en conservant la portance", () => {
  const plus = design({ ...g, mu: 100 }, false, "C25/30").geo.rows[0];
  const minus = design({ ...g, mu: -100 }, false, "C25/30").geo.rows[0];
  expect(minus.signedE).toBe(-plus.signedE!);
  expect(minus.effective).toBe(plus.effective);
  expect(minus.capacity).toBe(plus.capacity);
});

it("joint une planche A4 paysage et la bloque quand le BA reste à reprendre", () => {
  const p = {
    id: "x",
    type: "footing" as const,
    name: "Semelle",
    updatedAt: new Date().toISOString(),
    data: {
      ...predimDefaults("footing"),
      foundation: { ...g, B: 2.4, L: 2.4, h: 0.45, b: 0.4, l: 0.4, phi: 16 },
    },
  };
  const section = buildCalculationReport(p, { "reinforcement-plan": "full" })
    .sections[0];
  expect(section.blocks[0]).toMatchObject({
    kind: "plan",
    plan: { width: 297, height: 210, number: "SEM-01" },
  });
  p.data.foundation.B = 1.1;
  const revised = buildCalculationReport(p, { "reinforcement-plan": "full" })
    .sections[0];
  expect(revised.blocks[0].kind).toBe("text");
});

it("documente le sondage et donne les opérandes numériques de portance", () => {
  const footing = {
    id: "S2",
    name: "Semelle de vérification",
    type: "footing" as const,
    updatedAt: "2026-12-13T12:00:00Z",
    data: {
      ...predimDefaults("footing"),
      foundation: {
        ...g,
        net: 50,
        soilLayers: [
          {
            name: "Limon & sable",
            thickness: 1.2,
            weight: 18,
            pressure: 340,
            modulus: 7.7,
            cone: 0,
            testRef: "PM-05",
          },
          {
            name: "Grave",
            thickness: 3.8,
            weight: 21,
            pressure: 1200,
            modulus: 27,
            cone: 0,
            testRef: "PM-06",
          },
        ],
      },
    },
  };
  const report = buildCalculationReport(footing, {
    soil: "full",
    bearing: "full",
  });
  const [ground, bearingSection] = report.sections;
  expect(ground.blocks).toContainEqual(
    expect.objectContaining({
      kind: "table",
      rows: expect.arrayContaining([["2", "1,2 à 5", "Grave", "21"]]),
    }),
  );
  const profile = ground.blocks.find((b) => b.kind === "svg");
  expect(profile?.svg).toContain("Limon &amp; sable");
  expect(profile?.svg).toContain("#9cc9c0");
  const inequality = bearingSection.blocks.find(
    (b) =>
      b.kind === "formula" && b.latex.includes("Portance · ELU fondamental"),
  );
  expect(inequality).toMatchObject({
    kind: "formula",
    latex: expect.stringContaining("754\\;>\\;119.048"),
  });
});

it("affecte une couleur explicite au verdict et conserve son libellé", () => {
  const project = {
    id: "S2-status",
    name: "Vérification des cellules",
    type: "footing" as const,
    updatedAt: "2026-12-13T12:00:00Z",
    data: { ...predimDefaults("footing"), foundation: { ...g, net: 250 } },
  };
  const report = buildCalculationReport(project, { bearing: "full" });
  const portance = report.sections[0].blocks.find(
    (b) => b.kind === "table" && b.headers.includes("γ_{R,v}"),
  );
  expect(portance).toMatchObject({
    rows: [
      expect.arrayContaining(["ELU fondamental", "Non vérifié"]),
      expect.arrayContaining(["ELS caractéristique", "Non vérifié"]),
      expect.arrayContaining(["ELS quasi-permanent", "Non vérifié"]),
    ],
    statuses: [
      expect.arrayContaining(["fail"]),
      expect.arrayContaining(["fail"]),
      expect.arrayContaining(["fail"]),
    ],
  });
  project.data.foundation.net = 800;
  const checked = buildCalculationReport(project, {
    bearing: "full",
    checks: "full",
  });
  expect(
    checked.sections[1].blocks.find((b) => b.kind === "table"),
  ).toMatchObject({
    rows: expect.arrayContaining([expect.arrayContaining(["Vérifié"])]),
    statuses: expect.arrayContaining([expect.arrayContaining(["pass"])]),
  });
});
