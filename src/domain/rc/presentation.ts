/** Presentation only: the checked EC2 engines retain their mm/MPa boundaries. */
export function steelName(layout: any): string {
  if (layout.designation) return layout.designation;
  if (layout.groups)
    return layout.groups
      .map((g: any) => `${g.count} HA${g.phi_mm}`)
      .join(" + ");
  return `${layout.count} HA${layout.phi_mm}`;
}
export function columnSteelName(layout: any): string {
  return layout.mixed && layout.n > 4
    ? `4 HA${layout.phi} + ${layout.n - 4} HA${layout.phi_i}`
    : `${layout.n} HA${layout.phi}`;
}
export function steelBars(
  layout: any,
): { x_mm: number; offset_mm: number; phi_mm: number; row: number }[] {
  return (
    layout.bars ??
    layout.rows.flatMap((row: any, i: number) =>
      row.xs_mm.map((x_mm: number) => ({
        x_mm,
        offset_mm: row.offset_mm,
        phi_mm: row.phi_mm,
        row: i,
      })),
    )
  );
}
export function visibleCheck(check: any) {
  let factor = 1,
    unit = check.unit ?? "";
  if (unit === "mm²") {
    factor = 0.01;
    unit = "cm²";
  } else if (unit === "mm²/mm") {
    factor = 10;
    unit = "cm²/m";
  } else if (
    unit === "mm" &&
    !/diam[èe]tre|enrobage|granulat/i.test(check.name)
  ) {
    const spacing = /espacement|séparation|écart|crochet|retour|pas\b/i.test(
      check.name,
    );
    factor = spacing ? 0.1 : 0.001;
    unit = spacing ? "cm" : "m";
  }
  const convert = (value: any): any =>
    typeof value === "number"
      ? value * factor
      : Array.isArray(value)
        ? value.map(convert)
        : value;
  return {
    ...check,
    unit,
    value: convert(check.value),
    limit: convert(check.limit),
  };
}
