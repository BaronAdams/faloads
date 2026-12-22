import { professionalReportText } from "./report-language";
import type { CalculationReport, ReportBlock } from "./report";

/** Display only: computation traces retain their full numerical precision. */
export function reportNumber(value: number, latex = false): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = Number(value.toFixed(3));
  if (
    value !== 0 &&
    (Math.abs(value) < 0.001 ||
      Math.abs(value) >= 1e9 ||
      (Math.abs(value) < 0.1 && Math.abs((rounded - value) / value) > 0.005))
  ) {
    const [mantissa, power] = value.toExponential(3).split("e");
    const m = Number(mantissa).toString();
    const exponent = Number(power);
    return latex
      ? `${m}\\times10^{${exponent}}`
      : `${m.replace(".", ",")} × 10${superscript(exponent)}`;
  }
  return latex
    ? String(Object.is(rounded, -0) ? 0 : rounded)
    : rounded.toLocaleString("fr-FR", { maximumFractionDigits: 3 });
}
const superscript = (value: number) =>
  String(value).replace(
    /[-\d]/g,
    (x) =>
      ({
        "-": "⁻",
        "0": "⁰",
        "1": "¹",
        "2": "²",
        "3": "³",
        "4": "⁴",
        "5": "⁵",
        "6": "⁶",
        "7": "⁷",
        "8": "⁸",
        "9": "⁹",
      })[x]!,
  );

export function reportPrecision(text: string, latex = false): string {
  return text.replace(/(?<![\w.])(-?\d+[.,]\d{4,})(?![\d.])/g, (raw) => {
    const value = Number(raw.replace(",", "."));
    const display = reportNumber(value, latex);
    return latex || raw.includes(",") ? display : display.replace(",", ".");
  });
}
export type VerificationStatus = "pass" | "fail" | "unverified";
export const statusColors = {
  pass: { background: "#dff2e4", foreground: "#18552d" },
  fail: { background: "#fbe3e3", foreground: "#8c2020" },
  unverified: { background: "#fbe3e3", foreground: "#8c2020" },
};
export function tableStatus(
  block: Extract<ReportBlock, { kind: "table" }>,
  row: number,
  col: number,
): VerificationStatus | undefined {
  if (block.statuses?.[row]?.[col])
    return block.statuses[row][col] ?? undefined;
  if (
    !/état|verification|vérification|statut|dispense|conformité|condition satisfaite/i.test(
      block.headers[col],
    )
  )
    return;
  const value = block.rows[row][col]
    ?.trim()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  if (
    /^(oui|ok|o\.k\.|verifiee?|satisfai[ts]e?|conforme|dispense satisfaite)$/.test(
      value,
    )
  )
    return "pass";
  if (
    /^(non|non satisfai[ts]e?|non conforme|a corriger|a poursuivre)$/.test(
      value,
    )
  )
    return "fail";
  if (
    /^(non verifiee?|non calculee?|non justifiee?|hors domaine|second ordre \/ controle requis|calcul detaille (requis|necessaire)|a corriger \/ non justifie)$/.test(
      value,
    )
  )
    return "unverified";
}
export function formatReport(input: CalculationReport): CalculationReport {
  return {
    ...input,
    method: professionalReportText(input.method),
    sections: input.sections.map((s, sectionIndex) => {
      let subsection = 0,
        calculation = 0,
        insideHeading = false;
      return {
        ...s,
        title: professionalReportText(s.title),
        blocks: s.blocks.map((b) => {
          if (b.kind === "plan" || b.kind === "svg") return b;
          if (b.kind === "formula")
            return b.preservePrecision
              ? b
              : { ...b, latex: reportPrecision(b.latex, true) };
          if (b.kind === "table")
            return {
              ...b,
              rows: b.rows.map((row) =>
                row.map((value) => reportPrecision(value)),
              ),
            };
          if (b.kind === "calculation") {
            const number = insideHeading
              ? `${sectionIndex + 1}.${subsection}.${++calculation}`
              : `${sectionIndex + 1}.${++subsection}`;
            return {
              ...b,
              number,
              title: reportTitle(b.title),
              reference: professionalReportText(b.reference),
              substitution: b.preservePrecision
                ? b.substitution
                : reportPrecision(b.substitution, true),
              result: b.preservePrecision
                ? b.result
                : reportPrecision(b.result, true),
              explanation: reportPrecision(
                professionalReportText(b.explanation),
              ),
              conclusion:
                b.conclusion &&
                reportPrecision(professionalReportText(b.conclusion)),
            };
          }
          if (b.kind === "heading") {
            insideHeading = true;
            calculation = 0;
            return {
              ...b,
              number: `${sectionIndex + 1}.${++subsection}`,
              text: reportTitle(b.text),
            };
          }
          return {
            ...b,
            text: b.verbatim
              ? b.text
              : reportPrecision(professionalReportText(b.text)),
          };
        }),
      };
    }),
  };
}

export const reportTitle = (text: string) =>
  professionalReportText(text).replace(/^\s*\d+(?:\.\d+)*[a-z]?[.)]\s+/i, "");

/** Independent parameters in two compact blocks, with one value and one unit per label. */
export function reportParameters(entries: (string | number)[][]): ReportBlock {
  const split = Math.ceil(entries.length / 2);
  return {
    kind: "table",
    compact: true,
    headers: ["Paramètre", "Valeur", "Unité", "Paramètre", "Valeur", "Unité"],
    rows: entries
      .slice(0, split)
      .map((entry, i) =>
        [...entry, ...(entries[i + split] ?? ["", "", ""])].map((value) =>
          typeof value === "number" ? reportNumber(value) : value,
        ),
      ),
  };
}
