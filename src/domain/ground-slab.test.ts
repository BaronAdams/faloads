import { describe, it, expect } from "vitest";
import { groundSlabDefaults, groundSlabResults } from "./ground-slab";
import { projectTypes, typeInfo } from "./projects";
import { projectSchema } from "@/lib/storage";
import { validateProject } from "@/lib/project-io";
import { predimDefaults } from "./predim";
import { buildCalculationReport, reportSteps } from "./report";
describe("Dallage sur terre-plein", () => {
  it("uses area/thickness/density without treating the floor as a cantilever", () => {
    const m = groundSlabDefaults(),
      r = groundSlabResults(m);
    expect(r.area).toBe(30);
    expect(r.volume).toBeCloseTo(3.6);
    expect(r.selfWeight).toBe(3);
    expect(r.els).toBe(5.5);
    expect(r.elu).toBeCloseTo(7.65);
    const p = groundSlabResults({ ...m, pointLoad: 30 });
    expect(p.elu).toBe(r.elu);
    expect(p.minimumCm).toBe(15);
    expect(p.thicknessOk).toBe(false);
  });
  it("keeps the catalogue at 13 projects and preserves old balcony studies", () => {
    expect(projectTypes).toHaveLength(13);
    expect(projectTypes.some((t) => String(t.id) === "balcony")).toBe(false);
    expect(typeInfo("ground-slab").icon).toBe("10D");
    const project = {
      id: "old",
      name: "Balcon existant",
      type: "balcony",
      data: predimDefaults("balcony"),
      updatedAt: "2026-11-30T00:00:00Z",
    };
    expect(validateProject(project).type).toBe("balcony");
    expect(projectSchema.parse(project).name).toBe(project.name);
  });
  it("exports quantities and the actual scope, not a claimed complete slab design", () => {
    const p = {
      id: "slab",
      name: "Dallage atelier",
      type: "ground-slab" as const,
      data: groundSlabDefaults(),
      updatedAt: "2026-11-30T00:00:00Z",
    };
    const r = buildCalculationReport(
      p,
      Object.fromEntries(reportSteps(p.type).map((s) => [s.id, "full"])),
    );
    expect(r.sections.map((s) => s.id)).toEqual([
      "model",
      "loads",
      "quantities",
      "limits",
    ]);
    expect(JSON.stringify(r)).toContain("flexion sur support déformable");
    expect(JSON.stringify(r)).not.toContain("encastrement");
  });
});
