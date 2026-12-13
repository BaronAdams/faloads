export function tension(N: number, X: number, x: number, d: number) {
  return (N * (X - 0.7 * x) ** 2) / (7.2 * d * X);
}
function resistance(d: number, rho: number, fck: number) {
  const k = Math.min(2, 1 + Math.sqrt(0.2 / d));
  return Math.max(
    0.12 * k * Math.cbrt(100 * Math.min(0.02, rho) * fck),
    0.035 * k ** 1.5 * Math.sqrt(fck),
  );
}
export function steel(
  B: number,
  L: number,
  h: number,
  b: number,
  l: number,
  strip: boolean,
  N: number,
  fck: number,
  cover: number,
  phi: number,
  aggregate: number,
) {
  const area = B * L,
    bar = (Math.PI * phi ** 2) / 400,
    fyd = 500 / 1.15;
  const axes = (
    strip
      ? ([["B", B, b, L]] as const)
      : ([
          ["B", B, b, L],
          ["L", L, l, B],
        ] as const)
  ).map(([label, X, x, w], i) => {
    const d = h - (cover + phi * (0.5 + i)) / 1000;
    const force = tension(N, X, x, d),
      demand = (force * 10) / fyd;
    const minimum =
      Math.max(0.0013, (0.26 * 0.3 * fck ** (2 / 3)) / 500) * w * d * 1e4;
    const span = strip ? 1 : w - (2 * cover + phi) / 1000;
    const gaps = strip ? 0 : 1;
    const count = Math.max(
      Math.ceil(Math.max(demand, minimum) / bar),
      Math.ceil(span / Math.min(0.25, 2 * h)) + gaps,
    );
    const spacing = span / (count - gaps),
      provided = count * bar,
      rho = provided / 1e4 / (w * d);
    const shear = ((N / area) * Math.max(0, (X - x) / 2 - d)) / d / 1000,
      limit = resistance(d, rho, fck);
    return {
      label,
      d,
      force,
      demand,
      minimum,
      count,
      spacing,
      provided,
      rho,
      shear,
      limit,
      fits: spacing * 1000 - phi >= Math.max(20, phi, aggregate + 5),
    };
  });
  if (strip) return { axes };
  const d = (axes[0].d + axes[1].d) / 2,
    u0 = 2 * (b + l),
    edge = Math.min(B - b, L - l) / 2;
  const base = resistance(d, Math.sqrt(axes[0].rho * axes[1].rho), fck);
  const outside = (r: number) => area - b * l - u0 * r - Math.PI * r * r;
  const perimeter = (r: number) => u0 + 2 * Math.PI * r;
  let lo = 0,
    hi = Math.min(2 * d, edge);
  for (let i = 0; i < 60; i++) {
    const r = (lo + hi) / 2;
    if (outside(r) * u0 > r * perimeter(r) ** 2) lo = r;
    else hi = r;
  }
  const r = hi;
  return {
    axes,
    punch: {
      r,
      complete: edge >= 2 * d,
      face: N / (u0 * d * 1000),
      max: (0.4 * 0.6 * (1 - fck / 250) * fck) / 1.5,
      stress: (N * outside(r)) / (area * perimeter(r) * d * 1000),
      limit: (base * 2 * d) / r,
    },
  };
}
