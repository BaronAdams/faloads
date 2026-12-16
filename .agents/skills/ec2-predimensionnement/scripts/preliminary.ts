/** EC2 first generation. kN, m, MPa. Preliminary geometry is never a resistance verdict. */
export type SpanPosition = "isolated" | "edge" | "interior";
export const roundUp = (n: number, step = 0.01) =>
  Number((Math.ceil((n - 1e-10) / step) * step).toFixed(6));
export const strictUp = (n: number, step = 0.01) =>
  Number(((Math.floor((n + 1e-10) / step) + 1) * step).toFixed(6));
function positive(...v: number[]) {
  if (v.some((n) => !Number.isFinite(n) || n <= 0))
    throw Error(
      "Le prédimensionnement nécessite des valeurs strictement positives et finies.",
    );
}
export function limitingRatio(
  fck: number,
  rho = 0.005,
  rhoPrime = 0,
  K = 1,
  stress = 310,
) {
  positive(fck, rho, K, stress);
  if (fck > 50 || rhoPrime < 0 || rhoPrime >= rho)
    throw Error("Domaine : fck ≤ 50 MPa et 0 ≤ ρ′ < ρ.");
  const rho0 = 0.001 * Math.sqrt(fck);
  const base =
    rho <= rho0
      ? 11 +
        (1.5 * Math.sqrt(fck) * rho0) / rho +
        3.2 * Math.sqrt(fck) * (rho0 / rho - 1) ** 1.5
      : 11 +
        (1.5 * Math.sqrt(fck) * rho0) / (rho - rhoPrime) +
        (Math.sqrt(fck) / 12) * Math.sqrt(rhoPrime / rho0);
  return (K * base * 310) / stress;
}
/** Photo supplied by the user: e is total slab thickness, not effective depth. */
export function hussonSlab(
  span: number,
  position: SpanPosition,
  directions: 1 | 2,
) {
  positive(span);
  const divisor =
    position === "interior"
      ? 35
      : position === "edge" || directions === 2
        ? 30
        : 25;
  return { thickness: strictUp(span / divisor), divisor };
}
/** Uniform beam height. L is centre-to-centre span; a is support width. */
export function hussonBeam(spans: number[], supportWidth: number) {
  positive(...spans, supportWidth);
  if (!spans.length) throw Error("Ajoutez une travée.");
  const minima = spans.map(
    (L, i) =>
      L /
      (spans.length === 1 ? 14 : i === 0 || i === spans.length - 1 ? 18 : 20),
  );
  const height = strictUp(Math.max(...minima), 0.05);
  return { height, width: roundUp(Math.max(supportWidth, height / 2), 0.05) };
}
/** Conventional centred compression, 1% trial steel; §5.8.3.1 slenderness screening. */
export function compressionSection(input: {
  N: number;
  fck: number;
  fyk?: number;
  l0: number;
  length?: number;
  circular?: boolean;
  selfWeightHeight?: number;
  phiEf?: number;
  actualHeight?: number;
}) {
  const { N, fck, l0, length, circular } = input;
  positive(N, fck, l0);
  if (fck > 50)
    throw Error(
      "Le prédimensionnement en compression est limité à fck ≤ 50 MPa.",
    );
  if (length !== undefined) positive(length);
  const fcd = fck / 1.5,
    fyd = (input.fyk ?? 500) / 1.15;
  const sigma = Math.min(fyd, 400),
    rho = 0.01;
  const A = input.phiEf === undefined ? 0.7 : 1 / (1 + 0.2 * input.phiEf);
  for (
    let k = length ? 10 : 20;
    k <= (length ? 200 : 300);
    k += length ? 1 : 5
  ) {
    const dimension = k / 100;
    if (
      !length &&
      input.actualHeight !== undefined &&
      input.actualHeight < 3 * dimension
    )
      break;
    const area = length
      ? length * dimension
      : circular
        ? (Math.PI * dimension ** 2) / 4
        : dimension ** 2;
    const axial = N + 1.35 * 25 * area * (input.selfWeightHeight ?? 0);
    const n = axial / (area * fcd * 1000);
    const lambda = ((circular ? 4 : Math.sqrt(12)) * l0) / dimension;
    const lambdaLimit = (20 * A * 1.1 * 0.7) / Math.sqrt(n);
    if (
      axial <= area * (fcd + rho * sigma) * 1000 &&
      lambda <= lambdaLimit &&
      (!length || length >= 4 * dimension)
    )
      return { dimension, area, axial, lambda, lambdaLimit, rho };
  }
  throw Error(
    "Aucune section préliminaire dans le domaine géométrique : revoir les liaisons, les charges ou passer au dimensionnement complet.",
  );
}
/** EC2 7.16 + simple flexure of a 1 m strip; g follows the slope, q the horizontal area. */
export function staircase(input: {
  height: number;
  run: number;
  g: number;
  q: number;
  fck: number;
  cover: number;
  phi: number;
  rho?: number;
}) {
  const { height, run, g, q, fck, cover, phi } = input;
  positive(height, run, fck, cover, phi);
  if (g < 0 || q < 0)
    throw Error("Les charges doivent être positives ou nulles.");
  const cos = run / Math.hypot(height, run),
    rho = input.rho ?? 0.005;
  const ratio = limitingRatio(fck, rho);
  const axis = (cover + phi / 2) / 1000,
    fcd = fck / 1.5,
    fyd = 500 / 1.15;
  const mu = ((rho * fyd) / fcd) * (1 - (rho * fyd) / (2 * fcd));
  let thickness = roundUp(Math.max(0.12, run / ratio + axis));
  for (let i = 0; i < 300; i++) {
    const p = (1.35 * (g + 25 * thickness)) / cos + 1.5 * q;
    const moment = (p * run ** 2) / 8;
    const depth = Math.max(run / ratio, Math.sqrt(moment / (1000 * fcd * mu)));
    if (thickness - axis >= depth - 1e-10)
      return { thickness, moment, pressure: p, ratio, cos };
    thickness = roundUp(thickness + 0.01);
  }
  throw Error("La paillasse dépasse le domaine du prédimensionnement.");
}
/** ADETS figure 5.46: proportions for a cantilever T only, never a geotechnical verdict. */
export function retainingT(height: number) {
  positive(height);
  // The figure's H includes the base. Iterate the rounded base, not H=clear height.
  let base = 0.15;
  for (let i = 0; i < 100; i++) {
    const next = roundUp(Math.max(0.15, (height + base) / 12), 0.05);
    if (next === base) break;
    base = next;
  }
  const total = height + base;
  const width = roundUp(1.15 * (0.2 + 0.45 * total), 0.05);
  const top = Math.max(0.15, total / 24);
  const stem = roundUp(Math.max(total / 12, top + 0.02 * height), 0.05);
  const toe = roundUp(total / 6.5, 0.05);
  return {
    width,
    stem,
    base,
    toe,
    heel: Number((width - stem - toe).toFixed(6)),
  };
}
