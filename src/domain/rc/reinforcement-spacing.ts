export const spacingNumber = (cm: number) =>
  Number(cm.toFixed(1))
    .toLocaleString("fr-FR", { maximumFractionDigits: 1 })
    .replace(/[\u202f\u00a0]/g, " ");

/** Rounded display only; the calculation continues to use the original value. */
export function calculatedSpacingCm(cm: number) {
  const approximate = Math.abs(cm - Number(cm.toFixed(1))) > 1e-8;
  return `${approximate ? "≈ " : ""}${spacingNumber(cm)}`;
}

type Distribution = {
  count: number;
  pitch: number;
  maximumPitch: number;
  start: number;
  end: number;
};
// Usual centre-to-centre limits, in cm. They are never substituted for a
// calculated layout: its count, coordinates and steel area remain unchanged.
const usualPitches = [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40];
export function distributionSpacing(n: Distribution) {
  if (n.count < 2) return { text: "barre unique", maximum: null };
  const free = n.end - n.start;
  const maximum = usualPitches.find((cm) => {
    const pitch = cm / 100;
    return (
      pitch + 1e-10 >= n.pitch &&
      pitch <= n.maximumPitch + 1e-10 &&
      Math.ceil(free / pitch) + 1 === n.count
    );
  });
  return maximum === undefined
    ? { text: `e ≈ ${spacingNumber(n.pitch * 100)} cm`, maximum: null }
    : { text: `e ≤ ${spacingNumber(maximum)} cm`, maximum: maximum / 100 };
}
