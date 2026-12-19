import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults, rcColumnDefaults, type RCModel } from "./model";
import { rcPlans, planTikz } from "./plans";
import { planDxf } from "./plan-dxf";
import { buildRCReport, rcReportSteps } from "./report";
import { defaultReportSelection } from "../report";
function compute(m: RCModel) {
  return JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 25e6,
    }),
  );
}
it.each([rcBeamDefaults(), rcColumnDefaults()])(
  "preserves a custom title block in every output and the requested seven chapters ($kind)",
  (m) => {
    if (m.kind === "rc-beam") m.analysis.construction = "posed";
    m.documentation = {
      reference: "B1",
      level: "R+2",
      grid: "A–B",
      nationalAnnex: "Annexe du projet",
      structuralClass: "S4",
      cminDur_mm: 25,
      titleBlock: {
        organization: "Bureau Essai",
        projectTitle: "Résidence Test",
        projectReference: "DOS-42",
        drawnBy: "Ingénieur",
        checkedBy: "Contrôle",
        revision: "C",
        date: "08/12/2026",
        sheets: {
          [m.kind === "rc-beam" ? "BA-B01" : "BA-P01"]: {
            number: "PLAN-007",
            title: "Ferraillage validé pour revue",
          },
        },
      },
    };
    const r = compute(m),
      plans = rcPlans(m, r, {
        project: "fallback",
        author: "fallback",
        date: "fallback",
      });
    expect(plans[0].number).toBe("PLAN-007");
    expect(plans[0].title).toBe("Ferraillage validé pour revue");
    const text = plans[0].items
      .filter((p) => p.kind === "text")
      .map((p) => p.text)
      .join(" ");
    for (const value of [
      "Bureau Essai",
      "Résidence Test",
      "DOS-42",
      "Contrôle",
      "Plan PLAN-007",
      "Indice : C",
    ])
      expect(text).toContain(value);
    expect(planDxf(plans[0])).toContain("DOS-42");
    expect(planTikz(plans[0])).toContain("DOS-42");
    const p = {
      id: "test",
      name: "Projet",
      type: m.kind === "rc-beam" ? ("beam-size" as const) : ("column" as const),
      data: m,
      updatedAt: "2026-12-08T08:00:00Z",
    };
    const report = buildRCReport(
      p,
      m,
      r,
      defaultReportSelection(p.type, m),
      "Auteur",
      p.updatedAt,
    );
    expect(report.sections.slice(0, 7).map((s) => s.id)).toEqual(
      rcReportSteps(m.kind === "rc-column").map((s) => s.id),
    );
    expect(JSON.stringify(report)).toContain("R+2");
    expect(r.cover.verified).toBe(true);
  },
);
