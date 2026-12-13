import type { ReportBlock } from "./report";
import { reportNumber } from "./report-format";

/** Express the comparison with the actual operands, including failed checks. */
export function numericVerification(
  label: string,
  demand: number,
  resistance: number,
  unit?: string,
): ReportBlock {
  const passed = demand <= resistance;
  let left = reportNumber(demand, true);
  let right = reportNumber(resistance, true);
  const displayValue = (value: string) =>
    Number(value.replace(/\\times10\^\{(-?\d+)\}$/, "e$1"));
  const preservePrecision =
    demand !== resistance && displayValue(left) === displayValue(right);
  if (preservePrecision) {
    const exact = (value: number) =>
      String(value).replace(/e([+-]?\d+)$/, "\\times10^{$1}");
    left = exact(demand);
    right = exact(resistance);
  }
  // The relation is chosen on the unrounded result.
  return {
    kind: "formula",
    latex: String.raw`\text{${label}}\qquad ${left}\;${passed ? "\\le" : ">"}\;${right}${unit ? String.raw`\;\mathrm{${unit}}` : ""}\qquad\text{${passed ? "Vérifié" : "Non vérifié"}}`,
    ...(preservePrecision ? { preservePrecision } : {}),
  };
}

export function verificationTable(
  headers: string[],
  rows: {
    values: string[];
    verified: boolean;
  }[],
): Extract<ReportBlock, { kind: "table" }> {
  return {
    kind: "table",
    headers: [...headers, "Vérification"],
    rows: rows.map(({ values, verified }) => [
      ...values,
      verified ? "Vérifié" : "Non vérifié",
    ]),
    statuses: rows.map(({ verified }) => [
      ...headers.map(() => null),
      verified ? "pass" : "fail",
    ]),
  };
}
