import { bearing } from "../../.agents/skills/ec7-semelle/scripts/geo";
import type { Foundation } from "./foundation";

export const defaultFoundationActions = () => ({
  permanent: 400,
  variable: 100,
  psi2: 0.3,
  momentG: 0,
  momentQ: 0,
  horizontalG: 0,
  horizontalQ: 0,
});
export function resolveFoundationActions(
  f: Foundation,
  strip = false,
): Foundation {
  const a = f.actions;
  if (!a) return f;
  const A = f.B * (strip ? 1 : f.L);
  return {
    ...f,
    ultimate: 1.35 * a.permanent + 1.5 * a.variable,
    service: a.permanent + a.variable,
    sustained: a.permanent + a.psi2 * a.variable,
    mu: 1.35 * a.momentG + 1.5 * a.momentQ,
    ms: a.momentG + a.momentQ,
    mq: a.momentG + a.psi2 * a.momentQ,
    H: 1.35 * a.horizontalG + 1.5 * a.horizontalQ,
    favorable: a.permanent + A * (25 * f.h + f.fill),
  };
}
/** Characteristic G/Q sources remain correlated: one factor for N and M of each source. Sliding uses separate conservative envelopes.
 * The checked bearing method is reused for each admissible combination, without altering its formulas. */
export function foundationBearing(input: Foundation, strip: boolean) {
  const f = resolveFoundationActions(input, strip),
    L = strip ? 1 : f.L,
    base = bearing({ ...f, L });
  if (!f.actions) return { ...base, allRows: base.rows, automatic: false };
  const a = f.actions;
  type Row = Omit<(typeof base.rows)[number], "label"> & { label: string };
  const allRows: Row[] = [];
  const groups: Row[][] = [[], [], []];
  const add = (state: 0 | 1 | 2, g: number, q: number, self: 1 | 1.35) => {
    const N = g * a.permanent + q * a.variable,
      M = g * a.momentG + q * a.momentQ;
    // bearing applies 1.35 to self weight in its ELU slot. Scale its load-only geometry,
    // then restore the actual factor in the presentation trace. B and L never change.
    const factor = state === 0 ? self / 1.35 : 1;
    const call = bearing({
      ...f,
      L,
      h: f.h * factor,
      fill: f.fill * factor,
      ultimate: N,
      service: N,
      sustained: N,
      mu: M,
      ms: M,
      mq: M,
      H: 0,
      favorable: 0,
    });
    const row = {
      ...call.rows[state],
      N,
      M,
      gamma: self,
      label: `${base.rows[state].label} · ${String(g).replace(".", ",")} G + ${String(q).replace(".", ",")} Q · ${String(self).replace(".", ",")} poids propres`,
    };
    groups[state].push(row);
    allRows.push(row);
  };
  for (const g of [1, 1.35])
    for (const q of [0, 1.5])
      for (const self of [1, 1.35] as const) add(0, g, q, self);
  for (const q of [0, 1]) add(1, 1, q, 1);
  for (const q of [...new Set([0, a.psi2])]) add(2, 1, q, 1);
  const utilization = (r: Row) =>
    Math.max(
      r.ratio,
      r.contact > 0 ? r.minimumContact / r.contact : Infinity,
      r.e / (f.B / 3),
    );
  const rows = groups.map((group, i) => ({
    ...group.reduce((worst, row) =>
      utilization(row) > utilization(worst) ||
      (utilization(row) === utilization(worst) && row.ratio > worst.ratio)
        ? row
        : worst,
    ),
    label: base.rows[i].label,
  }));
  const errors: string[] = [];
  if (!base.centered && f.soilMode !== "net")
    errors.push(
      "Fournir qnet corrigé pour les cas avec moment ou effort horizontal.",
    );
  if (f.H > 0 && (!f.favorable || !f.delta))
    errors.push(
      "Renseigner le frottement de l’interface pour vérifier le glissement.",
    );
  if (f.H > base.friction) errors.push("Glissement ELU non vérifié.");
  if (allRows.some((r) => !r.eccentricOK))
    errors.push(
      "Limitation d’excentrement NF P94-261 non respectée pour au moins une combinaison.",
    );
  if (allRows.some((r) => r.e > f.B / 3))
    errors.push(
      "Excentrement supérieur à B/3. Les précautions et tolérances complémentaires nécessitent une étude spécifique.",
    );
  if (allRows.some((r) => r.V > r.capacity))
    errors.push("Portance insuffisante. Revoir la base ou les charges.");
  const required = Math.max(...allRows.map((r) => r.required));
  return {
    ...base,
    rows,
    allRows,
    errors,
    automatic: true,
    width:
      base.centered && base.net > 0 && Number.isFinite(required)
        ? Math.ceil(required * 20) / 20
        : null,
  };
}
