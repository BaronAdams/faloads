import type { RCBeamModel } from "./model";

/** Physical support faces, expressed in the engine's effective-span datum. */
export function beamSpanGeometry(
  m: RCBeamModel,
  i: number,
  effectiveLength?: number,
) {
  const leftWidth = m.supports[i].width_m,
    rightWidth = m.supports[i + 1].width_m,
    aLeft = Math.min(leftWidth / 2, m.section.h_cm / 200),
    aRight = Math.min(rightWidth / 2, m.section.h_cm / 200),
    length = effectiveLength ?? m.spans[i].ln_m + aLeft + aRight;
  return {
    length,
    leftFace: aLeft,
    rightFace: length - aRight,
    leftAxis: aLeft - leftWidth / 2,
    rightAxis: length - aRight + rightWidth / 2,
    leftEdge: aLeft - leftWidth,
    rightEdge: length - aRight + rightWidth,
  };
}

/** One metric scale for concrete and bars, independent of the mechanical view. */
export function beamReinforcementGeometry(m: RCBeamModel, maxDepth: number) {
  const total =
      m.spans.reduce((v, s) => v + s.ln_m, 0) +
      m.supports.reduce((v, s) => v + s.width_m, 0),
    scale = Math.min(840 / total, maxDepth / (m.section.h_cm / 100)),
    left = 500 - (total * scale) / 2,
    xs = [left + (m.supports[0].width_m * scale) / 2];
  let face = m.supports[0].width_m;
  const spans = m.spans.map((span, i) => {
    const geo = beamSpanGeometry(m, i),
      start = left + (face - geo.leftFace) * scale;
    const out = {
      start,
      end: start + geo.length * scale,
      clearStart: left + face * scale,
      clearEnd: left + (face + span.ln_m) * scale,
    };
    face += span.ln_m;
    xs.push(left + (face + m.supports[i + 1].width_m / 2) * scale);
    face += m.supports[i + 1].width_m;
    return out;
  });
  return {
    scale,
    left,
    right: left + total * scale,
    depth: (m.section.h_cm / 100) * scale,
    xs,
    spans,
  };
}
