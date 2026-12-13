export type Ground = {
  B: number;
  L: number;
  h: number;
  soilMode: "net" | "pmt" | "cpt";
  net: number;
  equivalent: number;
  factor: number;
  q0: number;
  fill: number;
  ultimate: number;
  service: number;
  sustained: number;
  mu: number;
  ms: number;
  mq: number;
  H: number;
  favorable: number;
  delta: number;
};
export function bearing(g: Ground) {
  if (
    ![
      g.B,
      g.L,
      g.h,
      g.net,
      g.equivalent,
      g.factor,
      g.q0,
      g.fill,
      g.ultimate,
      g.service,
      g.sustained,
      g.H,
      g.favorable,
      g.delta,
    ].every((v) => Number.isFinite(v) && v >= 0) ||
    ![g.mu, g.ms, g.mq].every(Number.isFinite) ||
    Math.min(g.B, g.L, g.h) <= 0 ||
    g.delta >= 90 ||
    !["net", "pmt", "cpt"].includes(g.soilMode)
  )
    throw new Error("Paramètres géotechniques invalides.");
  const { B, L, h, H, delta, favorable } = g;
  const A = B * L,
    weight = 25 * h + g.fill;
  const net = g.soilMode === "net" ? g.net : g.factor * g.equivalent;
  const rows = (
    [
      ["ELU fondamental", g.ultimate, g.mu, 1.35, 1.4, 1 / 15],
      ["ELS caractéristique", g.service, g.ms, 1, 2.3, 1 / 2],
      ["ELS quasi-permanent", g.sustained, g.mq, 1, 2.3, 2 / 3],
    ] as const
  ).map(([label, N, M, gamma, resistance, minimumContact]) => {
    const V = N + gamma * weight * A,
      e = V > 0 ? Math.abs(M) / V : Infinity,
      effective = Math.max(0, B - 2 * e) * L;
    const capacity = A * g.q0 + (effective * net) / (1.2 * resistance);
    const margin = g.q0 + net / (1.2 * resistance) - gamma * weight;
    return {
      label,
      N,
      M,
      gamma,
      resistance,
      signedE: V > 0 ? M / V : null,
      R0: A * g.q0,
      Rv: capacity - A * g.q0,
      V,
      e,
      effective,
      capacity,
      ratio: capacity ? V / capacity : Infinity,
      minimumContact,
      contact: effective / A,
      eccentricOK: effective / A >= minimumContact - 1e-12,
      ok:
        V > 0 &&
        net > 0 &&
        V <= capacity &&
        effective / A >= minimumContact - 1e-12 &&
        e <= B / 3,
      required: margin > 0 ? N / (L * margin) : Infinity,
    };
  });
  const friction = (favorable * Math.tan((delta * Math.PI) / 180)) / 1.21;
  const centered = !(H || g.mu || g.ms || g.mq);
  const errors: string[] = [];
  if (!centered && g.soilMode !== "net")
    errors.push(
      "Fournir qnet corrigé pour les cas avec moment ou effort horizontal.",
    );
  if (H > 0 && (!favorable || !delta || favorable > rows[0].V))
    errors.push(
      "Préciser V favorable total (≤ V ELU) et le frottement de l’interface.",
    );
  if (H > friction) errors.push("Glissement ELU non vérifié.");
  if (rows.some((r) => !r.eccentricOK))
    errors.push(
      "Limitation d’excentrement NF P94-261 non respectée pour au moins une combinaison.",
    );
  if (rows.some((r) => r.e > B / 3))
    errors.push(
      "Excentrement supérieur à B/3. Les précautions et tolérances complémentaires ne sont pas modélisées.",
    );
  if (rows.some((r) => r.V > r.capacity))
    errors.push("Portance insuffisante. Revoir la base ou les charges.");
  const required = Math.max(...rows.map((r) => r.required));
  return {
    rows,
    net,
    A,
    friction,
    centered,
    errors,
    width:
      centered &&
      net > 0 &&
      rows.every((r) => r.V > 0) &&
      Number.isFinite(required)
        ? Math.ceil(required * 20) / 20
        : null,
  };
}

// Cerema, tableau 25. Les modules de sol sont exprimés en MPa et q en kPa,
// ce qui donne directement des millimètres pour une largeur en mètres.
export function menard(
  width: number,
  length: number,
  q: number,
  initial: number,
  Ec: number,
  Ed: number,
  alpha: number,
) {
  if (
    ![width, length, q, initial, Ec, Ed, alpha].every(Number.isFinite) ||
    Math.min(width, length, Ec, Ed, alpha) <= 0 ||
    alpha > 1 ||
    initial < 0
  )
    return null;
  const B = Math.min(width, length);
  const ratio = Math.min(20, Math.max(width, length) / B);
  const shape = [
    [1, 1.1, 1.12],
    [2, 1.2, 1.53],
    [3, 1.3, 1.78],
    [5, 1.4, 2.14],
    [20, 1.5, 2.65],
  ];
  const i = shape.findIndex(([x], i) => i > 0 && x >= ratio);
  const [x, c, d] = shape[i - 1],
    [end, C, D] = shape[i];
  const t = (ratio - x) / (end - x),
    lc = c + (C - c) * t,
    ld = d + (D - d) * t;
  const increment = q - initial;
  if (increment <= 0 || Ec <= 0 || Ed <= 0 || alpha <= 0 || alpha > 1)
    return null;
  const sc = (alpha * increment * lc * B) / (9 * Ec);
  const sd = (2 * increment * 0.6 * ((ld * B) / 0.6) ** alpha) / (9 * Ed);
  return { sc, sd, total: sc + sd, lc, ld, q };
}
