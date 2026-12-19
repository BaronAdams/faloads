import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { retainingSchema } from "./model";
import {
  retainingPlotDetailing,
  roundPlotDistribution,
  retainingPlotContext,
  anchorageLengths,
  barShape,
  splitStraight,
} from "./plot-detailing";
import { orderedCalloutLeaders, retainingPlotPlans } from "./plot-plan";
import { buildRetainingReport } from "./report";
import { defaultReportSelection } from "../report";
import { reportDocument } from "@/lib/report-pdf";
const fixture = JSON.parse(
  readFileSync("tools/fixtures/retaining-example.json", "utf8"),
);
const solve = (m: unknown) =>
  JSON.parse(
    execFileSync(
      "python3",
      [
        "-c",
        "import sys,json;sys.path.insert(0,'public/ec2-engine');from retaining_design import run;print(json.dumps(run(json.load(sys.stdin))))",
      ],
      { input: JSON.stringify(m), encoding: "utf8" },
    ),
  );
const m = retainingSchema.parse(fixture.data),
  r = solve(m),
  date = "2026-12-19T12:45:00Z";
describe("Retaining plot detailing and actual drawing sheets", () => {
  it("checks independent EC2 anchorage/lap values and exact circular development", () => {
    const a = anchorageLengths(12, 25, true);
    // fctm=0.3*25^(2/3), fbd=2.25*0.7*fctm/1.5, sigma=500/1.15.
    expect(a.fbd).toBeCloseTo(2.693212116, 6);
    expect(a.lbd).toBe(0.49);
    expect(a.lap).toBe(0.73);
    expect(anchorageLengths(12, 25, false).lbd).toBe(0.7);
    const bent = barShape(
      [
        [0, 1],
        [0, 0],
        [1, 0],
      ],
      12,
    );
    expect(bent.length).toBeCloseTo(2 - 2 * 0.03 + (Math.PI * 0.03) / 2, 12);
    expect(bent.mandrel).toBe(48);
    expect(bent.valid).toBe(true);
    expect(
      barShape(
        [
          [0, 0.04],
          [0, 0],
          [1, 0],
        ],
        12,
      ).valid,
    ).toBe(true);
    expect(
      barShape(
        [
          [0, 0.02],
          [0, 0],
          [1, 0],
        ],
        12,
      ).valid,
    ).toBe(false);
    expect(
      barShape(
        [
          [0, 1],
          [0, 0],
          [1, 0],
        ],
        20,
      ).mandrel,
    ).toBe(140);
    const cut = splitStraight(29, 12, 1);
    expect(cut.segments).toBe(3);
    expect(cut.length).toBeCloseTo(31 / 3);
    expect(cut.length * cut.segments - (cut.segments - 1)).toBeCloseTo(29);
  });
  it("uses a single set of marks and counts every layer, starter, hook and lap in the masses", () => {
    const d = retainingPlotDetailing(m, r);
    expect(d.length).toBe(6);
    expect(d.bars).toHaveLength(16);
    expect(new Set(d.bars.map((b) => b.mark)).size).toBe(d.bars.length);
    for (const b of d.bars) {
      expect(b.count).toBeGreaterThan(0);
      expect(b.count % 1).toBe(0);
      expect(b.total).toBeCloseTo(b.count * b.shape.length, 10);
      expect(b.shape.length).toBeGreaterThan(0);
    }
    expect(d.totalMass).toBeCloseTo(
      d.masses.reduce((s, v) => s + v.mass, 0),
      10,
    );
    expect(d.massPerMetre * 6).toBeCloseTo(d.totalMass, 10);
    expect(d.bars.filter((b) => b.role === "Attentes en L")).toHaveLength(2);
    expect(
      d.bars.filter((b) => b.role === "Épingles 135°")[0].shape.angle,
    ).toBe(135);
    for (const zone of ["Talon sup.", "Talon inf.", "Patin sup.", "Patin inf."])
      expect(d.bars.filter((b) => b.zone === zone)).toHaveLength(2);
    const heel = d.bars.find((b) => b.zone === "Talon sup." && b.cross)!;
    expect(heel.cross!.at(-1)![0]).toBeLessThanOrEqual(
      m.geometry.toe - d.poor.lbd + 1e-9,
    );
    const toe = d.bars.find((b) => b.zone === "Patin inf." && b.cross)!;
    expect(toe.cross!.at(-1)![0]).toBeGreaterThanOrEqual(
      m.geometry.toe + m.geometry.stem + d.good.lbd,
    );
    expect(d.constructionReady).toBe(false);
    expect(d.issues.join(" ")).toContain("poussée au vide");
  });
  for (const type of ["t", "l"] as const)
    it(`keeps the 10 mm frame, fixed columns, all schedule rows and pagination for ${type}`, () => {
      const input = structuredClone(m);
      input.geometry.type = type;
      if (type === "l") Object.assign(input.geometry, { toe: 0, heel: 3.1 });
      const result = solve(input),
        d = retainingPlotDetailing(input, result);
      const plans = retainingPlotPlans(
        input,
        result,
        fixture.name,
        "Bureau Démo",
        date,
      );
      expect(plans).toHaveLength(2);
      const scheduleMarks: string[] = [];
      for (const [i, p] of plans.entries()) {
        expect([p.width, p.height]).toEqual([297, 210]);
        expect(p.footer).toBe("embedded");
        expect(p.items).toContainEqual({
          kind: "line",
          layer: "FRAME",
          dash: false,
          points: [
            [10, 10],
            [287, 10],
            [287, 200],
            [10, 200],
            [10, 10],
          ],
        });
        for (const item of p.items) {
          const points =
            item.kind === "line" || item.kind === "polygon"
              ? item.points
              : item.kind === "text" || item.kind === "circle"
                ? [[item.x, item.y]]
                : [];
          for (const [x, y] of points) {
            expect(x).toBeGreaterThanOrEqual(10);
            expect(x).toBeLessThanOrEqual(287);
            expect(y).toBeGreaterThanOrEqual(10);
            expect(y).toBeLessThanOrEqual(200);
          }
          if (
            item.kind === "text" &&
            i === 1 &&
            item.x === 17 &&
            item.y > 36 &&
            item.y < 158 &&
            /^R\d+$/.test(item.text)
          )
            scheduleMarks.push(item.text);
        }
        const labels = p.items
          .filter((v) => v.kind === "text")
          .map((v) => v.text)
          .join(" ");
        expect(labels).toContain(`Folio ${i + 1}/${plans.length}`);
        if (i === 0) expect(labels).toContain("hypothèse");
        expect(labels).toContain("non libéré pour exécution");
      }
      expect(scheduleMarks).toEqual(d.bars.map((b) => b.mark));
      if (process.env.RETAINING_PLAN_EVIDENCE) {
        mkdirSync(process.env.RETAINING_PLAN_EVIDENCE, { recursive: true });
        for (const [i, p] of plans.entries())
          writeFileSync(
            `${process.env.RETAINING_PLAN_EVIDENCE}/${type}-${i + 1}.json`,
            JSON.stringify(p),
          );
      }
    });
  it("keeps section-specific covers in the drawing and quantities", () => {
    const separate = structuredClone(m);
    separate.detailing.coverStem = 45;
    separate.detailing.coverBase = 75;
    const result = solve(separate),
      d = retainingPlotDetailing(separate, result);
    expect(d.a).toBeCloseTo(0.057);
    expect(d.ab).toBeCloseTo(0.087);
    const main = d.bars[0],
      toe = d.bars.find((b) => b.zone === "Patin inf." && b.cross)!;
    expect(main.cross![0][0]).toBeCloseTo(
      m.geometry.toe + m.geometry.stem - 0.057,
    );
    expect(toe.cross![0][1]).toBeCloseTo(0.087);
    expect(
      d.bars.find(
        (b) => b.zone === "Talon inf." && b.role === "Longitudinales",
      )!.shape.length,
    ).toBeCloseTo(6 - 2 * 0.087);
    const missing = structuredClone(fixture.data);
    delete missing.detailing.cover;
    expect(retainingSchema.parse(missing).detailing.cover).toBe(50);
  });
  it("bounds drawing primitives for short, tall and wide geometry", () => {
    for (const dims of [
      { height: 0.2, base: 0.5 },
      { height: 30, base: 2 },
      { height: 10, base: 10, toe: 10, stem: 2, top: 2, heel: 20 },
    ]) {
      const geometry = { ...m.geometry, ...dims };
      const input = { ...m, geometry };
      const plans = retainingPlotPlans(input, r, "Cas de cadrage", "BE", date);
      for (const plan of plans)
        for (const item of plan.items) {
          const points =
            item.kind === "line" || item.kind === "polygon"
              ? item.points
              : [[item.x, item.y]];
          for (const [x, y] of points) {
            expect(x).toBeGreaterThanOrEqual(10);
            expect(x).toBeLessThanOrEqual(287);
            expect(y).toBeGreaterThanOrEqual(10);
            expect(y).toBeLessThanOrEqual(200);
          }
        }
    }
  });
  it("routes label fans in source order without intersecting leaders", () => {
    const cases = [
      [
        { at: [80, 44], text: "R1" },
        { at: [82, 54], text: "R7" },
        { at: [80, 55], text: "R3" },
        { at: [80, 80], text: "R2" },
        { at: [130, 90], text: "R8/R9" },
        { at: [130, 98], text: "R10/R11" },
      ],
      [
        { at: [80, 44], text: "R4" },
        { at: [80, 55], text: "R6" },
        { at: [80, 83], text: "R5" },
        { at: [65, 90], text: "R14/R15" },
        { at: [65, 98], text: "R12/R13" },
      ],
    ];
    const orient = (a: number[], b: number[], c: number[]) =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (const entries of cases)
      for (const right of [true, false]) {
        const leaders = orderedCalloutLeaders(
          entries.map((e) => ({ ...e, at: e.at as [number, number] })),
          right,
        );
        for (let i = 0; i < leaders.length; i++)
          for (let j = i + 1; j < leaders.length; j++) {
            for (let a = 1; a < leaders[i].points.length; a++)
              for (let b = 1; b < leaders[j].points.length; b++) {
                const p = leaders[i].points[a - 1],
                  q = leaders[i].points[a],
                  r = leaders[j].points[b - 1],
                  s = leaders[j].points[b];
                const intersects =
                  orient(p, q, r) * orient(p, q, s) < -1e-8 &&
                  orient(r, s, p) * orient(r, s, q) < -1e-8;
                expect(intersects).toBe(false);
              }
          }
      }
  });
  it("uses integer spacing limits without exceeding the calculated pitch", () => {
    const q = roundPlotDistribution(6, 0.062, 1 / 6, 0.037);
    expect(q.nominalCm).toBe(15);
    expect(q.pitch).toBeLessThanOrEqual(0.15);
    expect(q.count).toBeGreaterThanOrEqual(
      Math.ceil((6 - 0.124) / (1 / 6)) + 1,
    );
    expect(() => roundPlotDistribution(0.15, 0.05, 0.075, 0.052)).toThrow();
    const detail = retainingPlotDetailing(m, r);
    for (const bar of detail.bars) {
      expect(Number.isInteger(bar.nominalSpacingCm)).toBe(true);
      expect(bar.pitch).toBeLessThanOrEqual(bar.nominalSpacingCm / 100 + 1e-9);
    }
  });
  it("defines the plot and separates drawings with bullets from the schedule", () => {
    const input = structuredClone(m);
    input.plan = { plotLength: 6 };
    const plans = retainingPlotPlans(input, r, "Mur de 12m", "BE", date),
      detail = retainingPlotDetailing(input, r);
    expect(retainingPlotContext(input).join(" ")).toContain(
      "Un plot est un tronçon",
    );
    const first = plans[0].items
      .filter((i) => i.kind === "text")
      .map((i) => i.text)
      .join(" ");
    expect(first).toContain("Longueur totale du mur");
    expect(first).toContain("6 m");
    expect(first).toContain("Notes techniques");
    expect(first).not.toContain("L. unitaire");
    expect(
      plans[0].items.filter((i) => i.kind === "circle" && i.filled).length,
    ).toBeGreaterThanOrEqual(15);
    for (const b of detail.bars) {
      const annotations = plans[0].items.filter(
        (i) => i.kind === "text" && i.text === b.mark,
      );
      expect(annotations.length).toBeGreaterThan(0);
      for (const label of annotations)
        if (label.kind === "text")
          expect(
            plans[0].items.some(
              (i) =>
                i.kind === "circle" &&
                !i.filled &&
                i.layer === "TEXT" &&
                i.x === label.x &&
                i.y === label.y,
            ),
          ).toBe(true);
      expect(
        plans[1].items.some(
          (i) => i.kind === "text" && i.text === `${b.count} HA${b.phi}`,
        ),
      ).toBe(true);
    }
    const lengths = plans[1].items.filter(
      (i) => i.kind === "text" && i.x === 210 && i.y > 36,
    );
    // Unit lengths occupy their own column and use the same centesimal precision as shapes.
    expect(lengths.length).toBeGreaterThan(0);
    for (const item of lengths)
      if (item.kind === "text")
        expect(item.text).toMatch(/^\d+(?: \d{3})*,\d{2}$/);
  });
  it("segments long bars with laps, keeps default plots bounded and reports impossible bends", () => {
    const large = structuredClone(m);
    large.geometry.length = 1000;
    large.plan = { plotLength: 1000 };
    const d = retainingPlotDetailing(large, r);
    expect(
      d.bars.find((b) => b.role.startsWith("Horizontales"))!.segments,
    ).toBeGreaterThan(80);
    for (const b of d.bars.filter((b) => b.segments > 1))
      expect(b.shape.length).toBeLessThanOrEqual(12);
    delete large.plan;
    expect(retainingPlotDetailing(large, r).totalMass).toBeCloseTo(
      retainingPlotDetailing(m, r).totalMass,
    );
    const l = structuredClone(m);
    l.geometry.type = "l";
    l.geometry.toe = 0;
    l.geometry.heel = 3.1;
    const detail = retainingPlotDetailing(l, solve(l));
    expect(detail.bars.filter((b) => !b.fit).length).toBeGreaterThan(0);
    expect(detail.issues.join(" ")).toContain("incompatible");
    expect(() =>
      retainingPlotDetailing(m, { ...r, geo: { ...r.geo, ok: false } }),
    ).toThrow();
    expect(
      retainingSchema.safeParse({ ...m, plan: { plotLength: 13 } }).success,
    ).toBe(false);
  });
  it("embeds all sheets after the calculation and suppresses the external footer only on framed plots", () => {
    const project = {
      id: "plot",
      type: "retaining",
      name: fixture.name,
      data: m,
      createdAt: date,
      updatedAt: date,
    } as const;
    const report = buildRetainingReport(
      project,
      m,
      r,
      defaultReportSelection("retaining", m),
      "BE",
      date,
    );
    const sheets = report.sections
      .flatMap((s) => s.blocks)
      .filter((b) => b.kind === "plan");
    expect(sheets).toHaveLength(2);
    const doc = reportDocument(report),
      footer = doc.footer as Function;
    expect(footer(20, 20)).toEqual({ text: "" });
    expect(footer(16, 20).columns).toBeDefined();
  });
});
