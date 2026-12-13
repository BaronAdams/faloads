import { footingHook } from "./hooks";

export function tension(N: number, X: number, x: number, d: number) {
  return (N * (X - 0.7 * x) ** 2) / (7.2 * d * X);
}
export function resistance(d: number, rho: number, fck: number) {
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
  if (
    ![B, L, h, b, l, N, fck, cover, phi, aggregate].every(Number.isFinite) ||
    Math.min(B, L, h, b, l, fck, phi) <= 0 ||
    Math.min(N, cover, aggregate) < 0 ||
    b >= B ||
    (!strip && l >= L) ||
    h <= (cover + 1.5 * phi) / 1000
  )
    throw new Error("Paramètres de semelle BA invalides.");
  const area = B * L,
    bar = (Math.PI * phi ** 2) / 400,
    fyd = 500 / 1.15;
  const directions = (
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
    // Paillé §14.4.3, sufficient straight anchorage criterion with end cover deducted.
    const sigma = (force * 10) / provided;
    const fbd = (2.25 * 0.7 * 0.3 * fck ** (2 / 3)) / 1.5;
    const basic = ((phi / 1000) * sigma) / (4 * fbd);
    const anchorage = Math.max(basic, 0.3 * basic, (10 * phi) / 1000, 0.1);
    const available = X / 4 - 0.175 * x - cover / 1000;
    const moment = force * 0.9 * d;
    // z >= 0.9 d for a rectangular compression block up to a/d = 0.2.
    const flexionRatio = moment / (0.18 * (fck / 1.5) * w * d * d * 1000);
    const shear = ((N / area) * Math.max(0, (X - x) / 2 - d)) / d / 1000,
      limit = resistance(d, rho, fck);
    return {
      label,
      X,
      x,
      sigma,
      fbd,
      anchorage,
      available,
      flexionRatio,
      maxSteel: 0.04 * w * h * 1e4,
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
  const axes = directions.map((axis, index) => {
    const straightAnchorageOK = axis.anchorage <= axis.available;
    const perpendicular = directions[1 - index];
    const hook =
      !straightAnchorageOK && perpendicular
        ? footingHook({
            phi,
            cover,
            clear: Math.max(20, phi, aggregate + 5),
            spacing: axis.spacing * 1000,
            crossSpacing: perpendicular.spacing * 1000,
            d: axis.d * 1000,
            X: axis.X * 1000,
            x: axis.x * 1000,
            steelForce: (axis.force * 1000) / axis.count,
            fbd: axis.fbd,
            fcd: fck / 1.5,
            anchorage: axis.anchorage * 1000,
          })
        : null;
    return {
      ...axis,
      straightAnchorageOK,
      hook,
      anchorageOK: straightAnchorageOK || hook?.verified === true,
    };
  });
  if (strip) return { axes };
  const d = (axes[0].d + axes[1].d) / 2;
  return {
    axes,
    punch: punching(
      B,
      L,
      b,
      l,
      d,
      Math.sqrt(axes[0].rho * axes[1].rho),
      fck,
      N,
    ),
  };
}
export function punching(
  B: number,
  L: number,
  b: number,
  l: number,
  d: number,
  rho: number,
  fck: number,
  N: number,
) {
  if (
    ![B, L, b, l, d, rho, fck, N].every(Number.isFinite) ||
    Math.min(B, L, b, l, d, fck) <= 0 ||
    Math.min(rho, N) < 0 ||
    b >= B ||
    l >= L
  )
    throw new Error("Paramètres de poinçonnement invalides.");
  const area = B * L,
    u0 = 2 * (b + l),
    edge = Math.min(B - b, L - l) / 2;
  const base = resistance(d, rho, fck);
  const at = (r: number) => {
    if (!Number.isFinite(r) || r <= 0 || r > Math.min(2 * d, edge) + 1e-12)
      throw new Error("Contour de contrôle hors domaine.");
    const inner = b * l + u0 * r + Math.PI * r * r;
    const u = u0 + 2 * Math.PI * r;
    return {
      r,
      inner,
      u,
      netForce: N * (1 - inner / area),
      stress: (N * (1 - inner / area)) / (u * d * 1000),
      limit: (base * 2 * d) / r,
    };
  };
  let lo = 0,
    hi = Math.min(2 * d, edge);
  for (let i = 0; i < 60; i++) {
    const r = (lo + hi) / 2,
      outside = area - b * l - u0 * r - Math.PI * r * r,
      u = u0 + 2 * Math.PI * r;
    if (outside * u0 > r * u * u) lo = r;
    else hi = r;
  }
  return {
    ...at(hi),
    complete: edge >= 2 * d,
    face: N / (u0 * d * 1000),
    max: (0.4 * 0.6 * (1 - fck / 250) * fck) / 1.5,
    at,
  };
}
