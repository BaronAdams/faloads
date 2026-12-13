/** EN 1991-1-4:2005, §§4–7. Closed rectangular buildings, horizontal wind.
 * FR parameters follow the supplied C3306 v1 (2014), not a current wind map.
 * kPa × m² = kN. Local pressures and global resultants are kept separate.
 */
import { z } from "zod";
export const windSchema = z.object({
  enabled: z.boolean(),
  profile: z.enum(["en", "fr-2014"]),
  country: z.string().max(120),
  reference: z.string().max(300),
  vb0: z.number().positive().max(100).nullable(),
  terrain: z.enum(["0", "I", "II", "III", "IIIa", "IIIb", "IV"]),
  cdir: z.number().positive().max(1),
  cseason: z.number().positive().max(1),
  co: z.number().min(1).max(5),
  rho: z.number().min(0.8).max(1.6),
  structural: z.enum(["eligible", "manual"]),
  framedWithPartitions: z.boolean(),
  cscd: z.number().positive().max(5),
  structuralReference: z.string().max(300),
  axis: z.enum(["x", "y", "both"]),
  internal: z.enum(["closed", "manual"]),
  cpi: z.number().min(-2).max(2),
  internalReference: z.string().max(300),
  friction: z.number().min(0).max(0.1),
  x_m: z.number().positive().max(1000),
  y_m: z.number().positive().max(1000),
  wallShare: z.number().positive().max(1),
});
export type WindModel = z.infer<typeof windSchema>;
export const windDefaults = (): WindModel => ({
  enabled: false,
  profile: "en",
  country: "",
  reference: "",
  vb0: null,
  terrain: "II",
  cdir: 1,
  cseason: 1,
  co: 1,
  rho: 1.25,
  structural: "eligible",
  framedWithPartitions: false,
  cscd: 1,
  structuralReference: "",
  axis: "both",
  internal: "closed",
  cpi: 0,
  internalReference: "",
  friction: 0.01,
  x_m: 10,
  y_m: 10,
  wallShare: 1,
});
const EN: Record<string, [number, number]> = {
  "0": [0.003, 1],
  I: [0.01, 1],
  II: [0.05, 2],
  III: [0.3, 5],
  IV: [1, 10],
};
const FR: Record<string, [number, number]> = {
  "0": [0.005, 1],
  II: [0.05, 2],
  IIIa: [0.2, 5],
  IIIb: [0.5, 9],
  IV: [1, 15],
};
export function windPeak(w: WindModel, z_m: number) {
  const t = (w.profile === "en" ? EN : FR)[w.terrain];
  if (!t)
    throw Error(
      "Cette catégorie de terrain ne correspond pas au profil normatif choisi.",
    );
  if (w.vb0 == null || !Number.isFinite(w.vb0) || w.vb0 <= 0)
    throw Error("Renseignez la vitesse de référence vb,0 du site en m/s.");
  if (!Number.isFinite(z_m) || z_m < 0 || z_m > 200)
    throw Error("Le profil de vent est limité à une hauteur de 200 m.");
  const [z0, zmin] = t,
    z = Math.max(zmin, z_m),
    vb = w.vb0 * w.cdir * w.cseason,
    kr = 0.19 * (z0 / 0.05) ** 0.07,
    cr = kr * Math.log(z / z0),
    kl =
      w.profile === "fr-2014"
        ? w.co * (1 - 2e-4 * (Math.log10(z0) + 3) ** 6)
        : 1,
    vm = cr * w.co * vb,
    Iv = kl / (w.co * Math.log(z / z0)),
    qb = (0.5 * w.rho * vb ** 2) / 1000,
    qp = ((1 + 7 * Iv) * 0.5 * w.rho * vm ** 2) / 1000;
  return {
    z_m,
    zEffective_m: z,
    z0_m: z0,
    zmin_m: zmin,
    vb_mps: vb,
    kr,
    cr,
    kl,
    vm_mps: vm,
    Iv,
    qb_kPa: qb,
    qp_kPa: qp,
    ce: qp / qb,
  };
}
function interpolate(r: number, points: [number, number][]) {
  if (r <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++)
    if (r <= points[i][0]) {
      const [a, x] = points[i - 1],
        [b, y] = points[i];
      return x + ((y - x) * (r - a)) / (b - a);
    }
  return points.at(-1)![1];
}
export function wallCoefficients(h: number, d: number, area = 10) {
  if (h <= 0 || d <= 0 || area <= 0)
    throw Error("Dimensions et aire chargée strictement positives requises.");
  const r = h / d,
    factor = area <= 1 ? 0 : area >= 10 ? 1 : Math.log10(area),
    blend = (one: number, ten: number) => one + (ten - one) * factor,
    D = interpolate(r, [
      [0.25, 0.7],
      [1, 0.8],
      [5, 0.8],
    ]),
    E = interpolate(r, [
      [0.25, -0.3],
      [1, -0.5],
      [5, -0.7],
    ]);
  return {
    A: blend(-1.4, -1.2),
    B: blend(-1.1, -0.8),
    C: -0.5,
    D: blend(1, D),
    E,
    correlation: interpolate(r, [
      [1, 0.85],
      [5, 1],
    ]),
  };
}
export function windReferenceBands(h: number, b: number) {
  if (h <= b) return [{ bottom: 0, top: h, ze: h }];
  if (h <= 2 * b)
    return [
      { bottom: 0, top: b, ze: b },
      { bottom: b, top: h, ze: h },
    ];
  const bands = [{ bottom: 0, top: b, ze: b }];
  let z = b;
  while (z < h - b - 1e-9) {
    const top = Math.min(z + b, h - b);
    bands.push({ bottom: z, top, ze: top });
    z = top;
  }
  bands.push({ bottom: h - b, top: h, ze: h });
  return bands;
}
export function windBuilding(
  w: WindModel,
  x_m: number,
  y_m: number,
  heights: number[],
) {
  windSchema.parse(w);
  if (!w.enabled) return null;
  if (!w.country.trim() || !w.reference.trim())
    throw Error(
      "Précisez le pays et la source de la vitesse de référence du vent.",
    );
  if (
    !heights.length ||
    heights.some((h) => !Number.isFinite(h) || h <= 0) ||
    !Number.isFinite(x_m + y_m) ||
    Math.min(x_m, y_m) <= 0
  )
    throw Error("Géométrie de référence du vent invalide.");
  const h = heights.reduce((a, b) => a + b, 0);
  const peak = windPeak(w, h);
  if (w.structural === "manual" && !w.structuralReference.trim())
    throw Error("Justifiez le coefficient structural cs·cd saisi.");
  if (w.internal === "manual" && !w.internalReference.trim())
    throw Error("Justifiez le coefficient de pression intérieure saisi.");
  const axes = (w.axis === "both" ? ["x", "y"] : [w.axis]) as ("x" | "y")[];
  const directions = axes.map((axis) => {
    const b = axis === "x" ? y_m : x_m,
      d = axis === "x" ? x_m : y_m;
    if (
      w.structural === "eligible" &&
      !(h < 15 || (w.framedWithPartitions && h < 100 && h < 4 * b))
    )
      throw Error(
        `Vent ${axis.toUpperCase()} : cs·cd = 1 non justifié par le domaine simplifié (§6.2). Renseignez un coefficient structural justifié.`,
      );
    const cscd = w.structural === "manual" ? w.cscd : 1,
      c = wallCoefficients(h, d, b * h),
      bands = windReferenceBands(h, b),
      // §5.3(4): friction may be neglected only for A_parallel <= 4 A_perp.
      frictionRequired = 2 * h * d + b * d > 4 * (2 * b * h),
      frictionForce = frictionRequired
        ? w.friction *
          peak.qp_kPa *
          (2 * h + b) *
          Math.max(0, d - Math.min(2 * b, 4 * h))
        : 0;
    if (frictionRequired && w.friction <= 0)
      throw Error(
        "Le frottement ne peut pas être négligé pour cette géométrie. Renseignez cfr.",
      );
    let bottom = 0;
    const floors = heights.map((height, index) => {
      const top = bottom + height;
      let F = 0,
        M = 0;
      for (const band of bands) {
        const lo = Math.max(bottom, band.bottom),
          hi = Math.min(top, band.top);
        if (hi <= lo) continue;
        const pressure =
            cscd *
            c.correlation *
            (windPeak(w, band.ze).qp_kPa * c.D - peak.qp_kPa * c.E),
          f = pressure * b * (hi - lo);
        F += f;
        M += (f * (lo + hi)) / 2;
      }
      // Friction on side walls/roof: equivalent storey distribution by height;
      // global moment is conservative at roof height for this ancillary force.
      const ff = (frictionForce * height) / h;
      F += ff;
      M += ff * h;
      const row = {
        index,
        bottom_m: bottom,
        top_m: top,
        height_m: height,
        force_kN: F,
        momentBase_kNm: M,
        pressure_kPa: F / (b * height),
        forceElu_kN: 1.5 * F,
      };
      bottom = top;
      return row;
    });
    const storeys = floors.map((f, i) => ({
      ...f,
      shear_kN: floors.slice(i).reduce((s, v) => s + v.force_kN, 0),
      moment_kNm: floors
        .slice(i)
        .reduce((s, v) => s + v.momentBase_kNm - v.force_kN * f.bottom_m, 0),
    }));
    const internal = w.internal === "closed" ? [0.2, -0.3] : [w.cpi],
      local = Object.entries(wallCoefficients(h, d, 10))
        .filter(([zone]) => zone !== "correlation")
        .map(([zone, cpe]) => ({
          zone,
          cpe,
          net_kPa: internal.map((cpi) => peak.qp_kPa * (cpe - cpi)),
        }));
    return {
      axis,
      b_m: b,
      d_m: d,
      cscd,
      coefficients: c,
      bands,
      local,
      frictionRequired,
      frictionForce_kN: frictionForce,
      storeys,
      baseShear_kN: storeys[0].shear_kN,
      baseMoment_kNm: storeys[0].moment_kNm,
    };
  });
  return {
    method: "EN 1991-1-4:2005",
    profile: w.profile,
    peak,
    height_m: h,
    directions,
    limits: [
      "Bâtiment fermé rectangulaire et prismatique ; vents ±X/±Y. Les efforts indiqués sont les valeurs absolues des cas symétriques.",
      "Pressions de toiture, torsion d’ensemble, ouvertures dominantes et effets de voisinage à étudier séparément.",
      "Les combinaisons d’actions sont à établir selon EN 1990. La descente verticale G/Q reste distincte du contreventement. Aucune répartition automatique du vent selon les rigidités des porteurs.",
    ],
  };
}
export type WindResult = NonNullable<ReturnType<typeof windBuilding>>;
