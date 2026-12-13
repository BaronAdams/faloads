type HookInput = {
  phi: number;
  cover: number;
  clear: number;
  spacing: number;
  crossSpacing: number;
  d: number;
  X: number;
  x: number;
  steelForce: number;
  fbd: number;
  fcd: number;
  anchorage: number;
};

/** Return a conservative 90° end detail, or the checks at the first trial diameter. */
export function footingHook({
  phi,
  cover,
  clear,
  spacing,
  crossSpacing,
  d,
  X,
  x,
  steelForce,
  fbd,
  fcd,
  anchorage,
}: HookInput) {
  const centerCover = cover + phi / 2;
  // Fit the bend between the first two bars of the perpendicular family.
  const separation = phi + clear;
  const endOffset = centerCover + separation;
  const horizontal = Math.min(
    crossSpacing - 2 * separation,
    X / 2 - 0.35 * x - endOffset,
  );
  const vertical = d - centerCover;
  const minTail = Math.max(5 * phi, 50);
  const minMandrel = (phi <= 16 ? 4 : 7) * phi;
  const ab = Math.min(centerCover, spacing / 2);
  const x0 = X / 2 - 0.35 * x;
  const bond = Math.PI * phi * fbd;
  const trial = (mandrel: number) => {
    const radius = (mandrel + phi) / 2;
    const tangent = Math.max(0, x0 - endOffset - radius);
    // Maximum of the Paillé tension envelope minus the bond on the straight leg.
    const peak = Math.min(tangent, (bond * x0 ** 2) / (2 * steelForce));
    const force = Math.max(
      0,
      steelForce * (1 - (peak / x0) ** 2) - bond * (tangent - peak),
    );
    const concreteMandrel = (force * (1 / ab + 1 / (2 * phi))) / fcd;
    const arc = (Math.PI * radius) / 2;
    const required = Math.max(force / bond, anchorage - tangent);
    const tail = Math.ceil(Math.max(minTail, required - arc) / 5) * 5;
    const developed = arc + tail;
    const rise = radius + tail;
    const verified =
      radius <= horizontal &&
      rise <= vertical &&
      concreteMandrel <= mandrel &&
      required <= developed;
    return {
      endOffset,
      mandrel,
      minMandrel,
      concreteMandrel,
      ab,
      radius,
      tail,
      minTail,
      rise,
      horizontal,
      vertical,
      force,
      required,
      developed,
      verified,
    };
  };
  const first = trial(Math.ceil(minMandrel / 5) * 5);
  if (first.verified) return first;
  const largest = 2 * Math.min(horizontal, vertical - minTail) - phi;
  for (let diameter = first.mandrel + 5; diameter <= largest; diameter += 5) {
    const detail = trial(diameter);
    if (detail.verified) return detail;
  }
  return first;
}
