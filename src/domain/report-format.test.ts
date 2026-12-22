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
import { numericVerification } from "./foundation-verification";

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
  it("preserves critical area operands through the final report formatting", () => {
    const report: CalculationReport = {
      project: "Poteau",
      author: "",
      type: "Note",
      method: "EC2",
      generatedAt: "2026-12-22T10:00:00Z",
      sections: [
        {
          id: "longitudinal",
          title: "Aciers",
          detail: "full",
          blocks: [
            { kind: "heading", text: "Justification finale" },
            {
              kind: "calculation",
              preservePrecision: true,
              title: "Résistance",
              reference: "EC2",
              explanation: "Application",
              formula: "F_c=1000A_cf_{cd}",
              substitution: "F_c=1000*0.2025*16.66666667",
              result: "F_c=3375",
            },
          ],
        },
      ],
    };
    const formatted = formatReport(report).sections[0].blocks[1];
    expect(formatted).toMatchObject({
      substitution: "F_c=1000*0.2025*16.66666667",
    });
    const content = reportDocument(report).content as any[];
    const group = content.find(
      (node) =>
        node.unbreakable &&
        node.stack?.some((child: any) =>
          JSON.stringify(child.text).includes("Justification finale"),
        ),
    );
    expect(group).toBeTruthy();
    expect(group.stack).toHaveLength(2);
    expect(group.stack[0].headlineLevel).toBeUndefined();
    expect(
      group.stack[1].stack.some(
        (node: any) => node.text === "Application numérique",
      ),
    ).toBe(true);
  });
  it("keeps extra digits when ordinary rounding would hide an exceeded limit", () => {
    const report: CalculationReport = {
      project: "Semelle",
      author: "",
      type: "Note",
      method: "EC2",
      generatedAt: "2026-12-08T08:00:00Z",
      sections: [
        {
          id: "checks",
          title: "Ancrage",
          detail: "full",
          blocks: [
            numericVerification("Ancrage droit B", 0.54126, 0.54125, "m"),
          ],
        },
      ],
    };
    expect(formatReport(report).sections[0].blocks[0]).toMatchObject({
      latex: expect.stringContaining("0.54126\\;>\\;0.54125"),
    });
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

it("renders mathematical headings/references and uses black text while retaining status backgrounds", async () => {
  const report: CalculationReport = {
    project: "Poteau",
    author: "",
    type: "Poteau BA",
    method: "EC2",
    generatedAt: "2026-12-08T08:00:00Z",
    sections: [
      {
        id: "steel",
        title: "Aciers",
        detail: "full",
        blocks: [
          { kind: "heading", text: String.raw`Contrôle $\lambda_{lim}$` },
          {
            kind: "calculation",
            title: "Fluage",
            reference: "EC2 — φef",
            explanation: "Calcul détaillé du coefficient",
            formula: String.raw`\varphi_{ef}=2`,
            substitution: "2=2",
            result: "2",
          },
          { kind: "table", headers: ["État"], rows: [["Satisfait"]] },
        ],
      },
    ],
  };
  const doc = reportDocument(report, undefined, (s) => !s.includes("φ"));
  const serialized = JSON.stringify(doc);
  expect(serialized).toContain('data-c=\\"1D706\\"');
  expect(serialized).not.toContain('"text":"EC2 — φef"');
  expect(serialized).not.toMatch(/#(?:26354e|17243f|56637a|3e6fce)/);
  expect(serialized).toContain('"fillColor":"#dff2e4"');
  expect(doc.defaultStyle?.color).toBe("#000000");
  const chapter = {
    id: "report-chapter-0",
    headlineLevel: 1,
    startPosition: { pageNumber: 2 },
  } as Parameters<NonNullable<typeof doc.pageBreakBefore>>[0];
  expect(doc.pageBreakBefore?.(chapter, [], [], [])).toBe(false);
  expect(
    doc.pageBreakBefore?.(
      chapter,
      [],
      [],
      [{ ...chapter, id: "same-page-stack", stack: true }],
    ),
  ).toBe(false);
  expect(
    doc.pageBreakBefore?.(
      chapter,
      [],
      [],
      [
        {
          ...chapter,
          id: "root-stack",
          startPosition: { ...chapter.startPosition, pageNumber: 1 },
        },
      ],
    ),
  ).toBe(false);
  expect(
    doc.pageBreakBefore?.(
      chapter,
      [],
      [],
      [{ ...chapter, id: "cover", stack: false }],
    ),
  ).toBe(true);
  const typst = await generateReportTypst(report);
  expect(typst).toContain('fill: rgb("000000")');
  expect(typst).not.toMatch(/26354e|17243f|56637a|3e6fce/);
});

it("rédaction professionnelle : garde les limites sans vocabulaire de développement", () => {
  const input = {
    project: "P",
    type: "Calcul",
    generatedAt: "",
    author: "",
    method: "Calcul EC2",
    sections: [
      {
        id: "limits",
        title: "Limites",
        detail: "full" as const,
        blocks: [
          {
            kind: "text" as const,
            text: "Le moteur suspend la vérification : hors périmètre de ce skill. Effet du second ordre non calculé.",
          },
          {
            kind: "formula" as const,
            latex: String.raw`\sigma_s=\frac{M}{zA_s}`,
          },
        ],
      },
    ],
  };
  const report = formatReport(input);
  const block = report.sections[0].blocks[0];
  expect(JSON.stringify(report)).not.toMatch(/moteur|skill/i);
  expect(block).toMatchObject({
    text: expect.stringContaining("Effet du second ordre non calculé"),
  });
  expect(report.sections[0].blocks[1]).toEqual(input.sections[0].blocks[1]);
});

it("conserve les noms de documents et les désignations saisis dans les tableaux", () => {
  const report = {
    project: "Massif moteur",
    type: "Calcul",
    author: "Bureau Skill",
    generatedAt: "",
    method: "EC2",
    sections: [
      {
        id: "data",
        title: "Données",
        detail: "full" as const,
        blocks: [
          {
            kind: "table" as const,
            headers: ["Moteur du projet", "Référence"],
            rows: [["Rapport du moteur", "SKILL-G2-2026"]],
          },
          {
            kind: "text" as const,
            text: "Origine des paramètres · Moteur SKILL-G2, version 1.23456",
            verbatim: true,
          },
        ],
      },
    ],
  };
  const result = formatReport(report);
  expect(result.project).toBe(report.project);
  expect(result.author).toBe(report.author);
  expect(result.sections[0].blocks[0]).toEqual(report.sections[0].blocks[0]);
  expect(result.sections[0].blocks[1]).toEqual(report.sections[0].blocks[1]);
});
