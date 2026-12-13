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
  if (left === right && demand !== resistance) {
    left = String(demand);
    right = String(resistance);
  }
  // The relation is chosen on the unrounded result.
  return {
    kind: "formula",
    latex: String.raw`\text{${label}}\qquad ${left}\;${passed ? "\\le" : ">"}\;${right}${unit ? String.raw`\;\mathrm{${unit}}` : ""}\qquad\text{${passed ? "Vérifié" : "Non vérifié"}}`,
  };
}
