import { describe, it, expect } from "vitest";
import {
  reportNumber,
  reportPrecision,
  formatReport,
  tableStatus,
} from "./report-format";
import { reportDocument } from "@/lib/report-pdf";
import { generateReportTypst } from "@/lib/report-typst";
import type { CalculationReport, ReportBlock } from "./report";

describe("Engineering reports: display precision and explicit verification states", () => {
  it("rounds applications to three decimals, retains small nonzero values and suppresses minus zero", () => {
    expect(reportNumber(12.345678)).toBe("12,346");
    expect(reportNumber(0.000378031, true)).toBe("3.78\\times10^{-4}");
    expect(reportNumber(0.0013, true)).toBe("1.3\\times10^{-3}");
    expect(reportNumber(-0)).toBe("0");
    expect(
      reportPrecision("M = 123.456789 kN·m ; x = 0,000378031 m"),
    ).not.toContain("456789");
  });
  it("does not round fixed normative coefficients or mutate the numerical source", () => {
    const calculation = {
      kind: "calculation",
      title: "Minimum",
      reference: "EC2 9.2",
      explanation: "Minimum de résistance",
      formula: "A_{s,min}=0.0013bd",
      substitution: "d=0.495678",
      result: "A_s=3.14159265",
    } as const;
    const input: CalculationReport = {
      project: "Essai",
      author: "",
      type: "Poutre BA",
      method: "EC2",
      generatedAt: "2026-12-08T08:00:00Z",
      sections: [
        { id: "test", title: "ELU", detail: "full", blocks: [calculation] },
      ],
    };
    const result = formatReport(input).sections[0].blocks[0];
    expect(result.kind).toBe("calculation");
    if (result.kind === "calculation") {
      expect(result.formula).toContain("0.0013");
      expect(result.substitution).toBe("d=0.496");
      expect(result.result).toBe("A_s=3.142");
    }
    expect(calculation.substitution).toBe("d=0.495678");
  });
  it("colors only verification cells, preserves text and distinguishes a physical state", async () => {
    const block: Extract<ReportBlock, { kind: "table" }> = {
      kind: "table",
      headers: ["Contrôle", "État"],
      rows: [
        ["Bielle", "Satisfait"],
        ["Flèche", "Non satisfait"],
        ["Feu", "Non vérifié"],
        ["Béton", "Non fissurée"],
      ],
    };
    expect(tableStatus(block, 0, 1)).toBe("pass");
    expect(tableStatus(block, 1, 1)).toBe("fail");
    expect(tableStatus(block, 2, 1)).toBe("unverified");
    expect(tableStatus(block, 3, 1)).toBeUndefined();
    const report: CalculationReport = {
      project: "Essai",
      author: "",
      type: "Note",
      method: "EC2",
      generatedAt: "2026-12-08T08:00:00Z",
      sections: [
        {
          id: "checks",
          title: "Vérifications",
          detail: "full",
          blocks: [block],
        },
      ],
    };
    const pdf = JSON.stringify(reportDocument(report));
    expect(pdf).toContain('"fillColor":"#dff2e4"');
    expect(pdf).toContain('"fillColor":"#fbe3e3"');
    expect(pdf).toContain("Non vérifié");
    const typst = await generateReportTypst(report);
    expect(typst).toContain('table.cell(fill: rgb("dff2e4"))');
    expect(typst).toContain('table.cell(fill: rgb("fbe3e3"))');
  });
});

it("numbers subsections and their calculations consistently, including repeated exports", async () => {
  const calculation = (title: string): ReportBlock => ({
    kind: "calculation",
    title,
    reference: "EC2 6.1",
    explanation: "Application numérique de la méthode",
    formula: "x=1",
    substitution: "x=1",
    result: "x=1",
  });
  const source: CalculationReport = {
    project: "Exemple",
    author: "",
    type: "Poutre BA",
    method: "EC2",
    generatedAt: "2026-12-08T08:00:00Z",
    sections: [
      {
        id: "first",
        title: "Matériaux",
        detail: "full",
        blocks: [
          calculation("1. Module"),
          { kind: "heading", text: "Résistances" },
          calculation("1. Béton"),
          calculation("2. Acier"),
          { kind: "heading", text: "Durabilité" },
          calculation("1. Enrobage"),
        ],
      },
      {
        id: "second",
        title: "Géométrie",
        detail: "full",
        blocks: [
          { kind: "heading", text: "Dimensions" },
          calculation("1. Hauteur utile"),
        ],
      },
    ],
  };
  const numbered = formatReport(source);
  expect(
    numbered.sections[0].blocks.map((b) =>
      b.kind === "heading" || b.kind === "calculation" ? b.number : null,
    ),
  ).toEqual(["1.1", "1.2", "1.2.1", "1.2.2", "1.3", "1.3.1"]);
  expect(formatReport(numbered)).toEqual(numbered);
  expect(source.sections[0].blocks[0]).not.toHaveProperty("number");
  const rendered = JSON.stringify(reportDocument(source));
  expect(rendered).toContain("1.2 Résistances");
  expect(rendered).toContain("1.2.1 Béton");
  const typst = await generateReportTypst(source);
  expect(typst).toContain('== 1.2 #text("Résistances")');
  expect(typst).toContain('#strong[1.2.1 #text("Béton")]');
  expect(typst).toContain('= 2. #text("Géométrie")');
});
