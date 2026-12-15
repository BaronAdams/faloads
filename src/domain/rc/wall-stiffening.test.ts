import { expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { rcWallSchema } from "./wall-model";
import { buildWallReport, wallReportSteps } from "./wall-report";
import { latexSvg } from "@/lib/report-pdf";
import { wallStiffeningSvg } from "./wall-stiffening-drawing";
import type { Project } from "@/lib/storage";
import type { ReportSelection } from "../report";

it("keeps stiffener inputs and renders all composed-section equations", async () => {
  const m = rcWallSchema.parse(
    JSON.parse(
      readFileSync(
        ".agents/skills/ec2-voile/examples/voile-raidisseurs.json",
        "utf8",
      ),
    ),
  );
  const r = JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
    }),
  );
  expect(m.geometry.stiffeners).toHaveLength(3);
  const p: Project = {
    id: "VR03",
    name: "Voile VR-03",
    type: "wall",
    data: m,
    updatedAt: "2026-12-15T10:00:00Z",
  };
  const report = buildWallReport(
    p,
    m,
    r,
    Object.fromEntries(
      wallReportSteps(true).map((s) => [s.id, "full"]),
    ) as ReportSelection,
    "Bureau de calcul",
    p.updatedAt,
  );
  const serialized = JSON.stringify(report);
  expect(serialized).toContain("Longueur participante");
  expect(serialized).toContain("R3");
  expect(serialized).not.toMatch(/skill|moteur|adaptateur|pédagogique/i);
  for (const s of report.sections)
    for (const b of s.blocks) {
      const formulas =
        b.kind === "calculation"
          ? [b.formula, b.substitution, b.result]
          : b.kind === "formula"
            ? [b.latex]
            : [];
      for (const formula of formulas)
        expect(await latexSvg(formula)).not.toContain("merror");
    }
});

it("labels the geometry without non-finite vertices, including short and asymmetric returns", () => {
  const m = rcWallSchema.parse(
    JSON.parse(
      readFileSync(
        ".agents/skills/ec2-voile/examples/voile-raidisseurs.json",
        "utf8",
      ),
    ),
  );
  for (const n of [1, 3]) {
    const svg = wallStiffeningSvg({
      ...m.geometry,
      stiffeners: m.geometry.stiffeners!.slice(0, n),
    });
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    expect(svg).toContain("R1");
    if (n === 3) expect(svg).toContain("R3");
  }
});
