import type { RCAction } from "./model";
/** Only share eccentricities when doing so preserves every existing action. */
export function commonColumnActions(actions: RCAction[]) {
  const g = actions.find((a) => a.category === "G"),
    q = actions.find((a) => a.category === "Q");
  return actions.length === 2 &&
    g &&
    q &&
    actions.every(
      (a) =>
        a.N_kN >= 0 &&
        !a.axial.length &&
        Object.values(a.moments).every((p) =>
          Object.values(p).every((v) => v === 0),
        ),
    ) &&
    g.eccentricity_m.y === q.eccentricity_m.y &&
    g.eccentricity_m.z === q.eccentricity_m.z
    ? { g, q }
    : null;
}
