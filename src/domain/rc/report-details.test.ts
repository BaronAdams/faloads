import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { rcBeamDefaults, rcColumnDefaults, type RCModel } from "./model";
import { buildRCReport } from "./report";
import { defaultReportSelection } from "../report";
import { latexSvg } from "@/lib/report-pdf";
import { generateReportTypst } from "@/lib/report-typst";
import type { RCResult } from "@/lib/rc-engine";
import type { Project } from "@/lib/storage";

const beam = rcBeamDefaults();
beam.analysis.construction = "posed";
const T = structuredClone(beam);
T.section.type = "t";
const column = rcColumnDefaults();
const stiff = structuredClone(column);
stiff.options.second_order_method = "rigidite";
const C = structuredClone(column);
C.section.b_cm = 40;
C.section.h_cm = 45;
C.geometry.l_m = 2.1;
C.geometry.effective = "lengths";
C.geometry.l0y_m = 1.4;
C.geometry.l0z_m = 1.4;
C.loads.mode = "direct";
C.loads.self_weight = false;
C.loads.direct.NEd_kN = 3380;
C.detailing.lap = false;
const A = structuredClone(column);
A.section.b_cm = 60;
A.section.h_cm = 35;
A.geometry.l_m = 5;
A.loads.mode = "direct";
A.loads.self_weight = false;
A.loads.direct.NEd_kN = 990;
A.loads.direct.y.M_mid_kNm = 200;
const circular = structuredClone(column);
circular.section.type = "circ";
function make(m: RCModel, name = "Justification BA") {
  const r: RCResult = JSON.parse(
    execFileSync("python3", ["public/ec2-engine/bridge.py"], {
      input: JSON.stringify(m),
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024,
    }),
  );
  const p: Project = {
    id: "proof",
    name,
    type: m.kind === "rc-beam" ? "beam-size" : "column",
    data: m,
    updatedAt: "2026-12-07T10:00:00Z",
  };
  const report = buildRCReport(
    p,
    m,
    r,
    defaultReportSelection(p.type, m),
    "Bureau de calcul",
    "2026-12-07T10:00:00Z",
  );
  return { report, r, p };
}
describe("Stepwise BA calculation notes", () => {
  it.each([
    ["rectangular beam", beam],
    ["T beam", T],
    ["column curvature", column],
    ["column stiffness", stiff],
    ["compressed pivot C", C],
    ["combined bending case A", A],
    ["circular compression", circular],
  ] as const)(
    "renders every formula and numerical substitution: %s",
    (_name, m) => {
      const { report, r } = make(m);
      const calculations = report.sections
        .flatMap((s) => s.blocks)
        .filter((b) => b.kind === "calculation");
      expect(calculations.length).toBeGreaterThan(
        m.section.type === "circ" ? 0 : 10,
      );
      for (const c of calculations)
        if (c.kind === "calculation") {
          expect(c.reference.length).toBeGreaterThan(6);
          expect(c.explanation.length).toBeGreaterThan(20);
          for (const latex of [c.formula, c.substitution, c.result]) {
            expect(latex).not.toMatch(/undefined|NaN|Infinity/);
            expect(latex).not.toMatch(
              /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/,
            );
            expect(latex).not.toMatch(
              /(?<!\\)\b(?:kappa|zeta|varepsilon|qquad|mathrm)\b/,
            );
            expect(latexSvg(latex).svg).not.toContain("merror");
          }
        }
      const serialized = JSON.stringify(report);
      expect(serialized).toContain("BAEL");
      expect(serialized).toContain("première génération");
      if (m.kind === "rc-column") {
        const steel = report.sections.find((s) => s.id === "longitudinal")!;
        const labels = steel.blocks
          .filter((b) => b.kind === "calculation")
          .map((b) => (b.kind === "calculation" ? b.title : ""));
        expect(labels).toContain(
          "Effort restant à reprendre et section d’acier calculée",
        );
        expect(labels).toContain(
          "Minimum réglementaire et besoin retenu en compression simple",
        );
        expect(labels).toContain("Nomenclature et section réellement disposée");
        if (!r.circular) {
          expect(labels).toContain(
            "Résultante du béton et équilibres de N et M",
          );
          expect(labels).toContain("Enveloppe des aciers dans les deux plans");
          expect(labels).toContain("Intégration de la zone de béton comprimée");
          expect(labels).toContain(
            "Application numérique de l’équilibre du moment",
          );
          expect(labels).toContain(
            "Vérification avec les aciers réellement disposés",
          );
          if (
            r.reinforcement.As_face_req_y_cm2 > 0 ||
            r.reinforcement.As_face_req_z_cm2 > 0
          )
            expect(labels.some((title) => title.startsWith("Lecture de"))).toBe(
              true,
            );
          for (const c of r.verification.sections) {
            const t = c.design_trace;
            expect(t).toBeTruthy();
            if (t.required) expect(t.required.N_kN).toBeCloseTo(t.NEd_kN, 5);
          }
        }
        const loads = JSON.stringify(
          report.sections.find((s) => s.id === "loads"),
        );
        expect(loads).toContain("N_{Ed}");
        expect(loads).not.toMatch(/q_\{|qEL[SU]/);
      }
    },
  );
  it("keeps summaries short and distinguishes stress, cracking and deflection exemptions", () => {
    const { report, r, p } = make(beam);
    const els = report.sections.find((s) => s.id === "service")!;
    const all = JSON.stringify(els);
    expect(all).toContain("Ouverture calculée");
    expect(all).toContain("calcul de la flèche par courbures");
    expect(all).toContain("flèche finale QP");
    expect(all).toContain("0,45 fck");
    expect(all).toContain("ne s’agit pas d’une valeur calculée de flèche");
    const summary = buildRCReport(
      p,
      beam,
      r,
      { service: "summary" },
      "",
      "2026-12-07T10:00:00Z",
    );
    expect(
      summary.sections[0].blocks.some((b) => b.kind === "calculation"),
    ).toBe(false);
    expect(summary.sections[0].blocks.length).toBeLessThan(els.blocks.length);
  });
  it("exports self-contained Typst with escaped text and no remote packages", async () => {
    const { report } = make(beam, 'Projet #panic("injection") [test] \\u1234');
    // This case tests Typst syntax and escaping; full vector drawing/font
    // rendering is covered by the packaged browser and export tests.
    report.sections = report.sections
      .filter((s) => s.id !== "drawing")
      .map((s) => ({ ...s, blocks: s.blocks.filter((b) => b.kind !== "svg") }));
    const source = await generateReportTypst(report);
    expect(source).toContain('font: "Arial"');
    expect(source).toContain('counter(page).display("1 / 1", both: true)');
    expect(source).toContain('bytes("<svg');
    expect(source).toContain('Projet #panic(\\"injection\\") [test]');
    expect(source).not.toContain('#import "@preview/');
    expect(source).not.toContain('image("http');
    expect(source).not.toMatch(/undefined|NaN|Infinity/);
  });
});
