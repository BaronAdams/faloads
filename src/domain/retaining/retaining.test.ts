import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { retainingDefaults, retainingSchema } from "./model";
import { buildRetainingReport } from "./report";
import { reportSteps, defaultReportSelection } from "../report";
import { validateProject } from "@/lib/project-io";
import type { Project } from "@/lib/storage";
import { latexSvg } from "@/lib/report-pdf";
const fixture = JSON.parse(
  readFileSync("tools/fixtures/retaining-example.json", "utf8"),
);
const calculate = (m: unknown) =>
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
const project = {
  id: "retaining-test",
  name: fixture.name,
  type: "retaining",
  createdAt: "2026-12-13T12:00:00Z",
  updatedAt: "2026-12-13T12:00:00Z",
  data: fixture.data,
} as Project;
describe("Retaining project and report contract", () => {
  it("validates the schema and imported project, rejects incompatible geometry", () => {
    expect(retainingSchema.safeParse(retainingDefaults()).success).toBe(true);
    expect(() => validateProject(project)).not.toThrow();
    const bad = structuredClone(fixture.data);
    bad.geometry.type = "l";
    expect(retainingSchema.safeParse(bad).success).toBe(false);
    bad.geometry.type = "t";
    bad.soil.slope = bad.soil.phi;
    expect(retainingSchema.safeParse(bad).success).toBe(false);
  });
  it("orders geotechnics before RC and renders all mathematical expressions", () => {
    const m = retainingSchema.parse(fixture.data),
      result = calculate(m),
      selection = defaultReportSelection("retaining", m);
    expect(Object.values(selection).every((v) => v === "full")).toBe(true);
    expect(reportSteps("retaining", m).map((s) => s.id)).toEqual([
      "model",
      "soil",
      "actions",
      "geo",
      "rc",
      "drawing",
    ]);
    const report = buildRetainingReport(
      project,
      m,
      result,
      selection,
      "CaliSigma",
      "2026-12-13T12:00:00Z",
    );
    const blocks = report.sections.flatMap((s) => s.blocks);
    for (const b of blocks)
      if (b.kind === "formula") expect(() => latexSvg(b.latex)).not.toThrow();
      else if (b.kind === "calculation")
        for (const expression of [b.formula, b.substitution, b.result])
          expect(() => latexSvg(expression)).not.toThrow();
    const geo = report.sections.find((s) => s.id === "geo")!;
    expect(
      geo.blocks.some(
        (b) =>
          b.kind === "table" && b.statuses?.some((row) => row.includes("pass")),
      ),
    ).toBe(true);
    expect(blocks.some((b) => b.kind === "svg" && b.svg.includes("β"))).toBe(
      true,
    );
    expect(
      blocks.some(
        (b) =>
          b.kind === "plan" && b.plan.width === 297 && b.plan.height === 210,
      ),
    ).toBe(true);
    expect(JSON.stringify(report)).toContain("σ");
  }, 15000);
  it("retains adverse values and red verdict cells, without an RC plan", () => {
    const m = retainingSchema.parse(fixture.data);
    m.soil.net = 1;
    const report = buildRetainingReport(
      project,
      m,
      calculate(m),
      defaultReportSelection("retaining", m),
      "",
      "2026-12-13T12:00:00Z",
    );
    const blocks = report.sections.flatMap((s) => s.blocks);
    expect(
      blocks.some(
        (b) =>
          b.kind === "table" && b.statuses?.some((row) => row.includes("fail")),
      ),
    ).toBe(true);
    expect(JSON.stringify(report)).toContain("Non vérifié");
    expect(blocks.some((b) => b.kind === "plan")).toBe(false);
    expect(JSON.stringify(report)).toContain("suspendu");
  });
});
