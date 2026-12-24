/** EC2 2004 §§8.3, 8.4, 8.7. Quantities are per plot, never per whole wall.
 * A geometric fit is not a verification of an opening-corner strut-and-tie node.
 */
import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { schedules, retainingTransverseDetail } from "./plan";
import { transverseRules } from "../rc/transverse-details";
import { barDistribution } from "../rc/distribution-plan";
export type P2 = [number, number];
export type BarShape = {
  points: P2[];
  vertices: P2[];
  length: number;
  mandrel: number;
  radius: number;
  dimensions: number[];
  angle: number;
  valid: boolean;
};
export type PlotBar = {
  mark: string;
  zone: string;
  role: string;
  phi: number;
  count: number;
  pitch: number;
  nominalSpacingCm: number;
  nominalXSpacingCm?: number;
  shape: BarShape;
  total: number;
  mass: number;
  cross?: P2[];
  dots?: P2[];
  fit: boolean;
  comment?: string;
  segments: number;
};
export const nominalMass: Record<number, number> = {
  6: 0.222,
  8: 0.395,
  10: 0.617,
  12: 0.888,
  14: 1.208,
  16: 1.578,
  20: 2.466,
  25: 3.853,
  32: 6.313,
};
const distance = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** True circular centre-line fillets: graphics are sampled, lengths analytical. */
export function barShape(vertices: P2[], phi: number, bend = 90): BarShape {
  const mandrel = (phi <= 16 ? 4 : 7) * phi,
    radius = (mandrel + phi) / 2000;
  let length = vertices
    .slice(1)
    .reduce((s, p, i) => s + distance(vertices[i], p), 0);
  const points: P2[] = [vertices[0]];
  let valid = true;
  const tangents = vertices.map(() => 0);
  const dimensions = vertices.slice(1).map((p, i) => distance(vertices[i], p));
  for (let i = 1; i < vertices.length - 1; i++) {
    const a = vertices[i - 1],
      b = vertices[i],
      c = vertices[i + 1];
    const la = distance(a, b),
      lb = distance(b, c);
    if (la < 1e-10 || lb < 1e-10) {
      valid = false;
      continue;
    }
    const u: P2 = [(b[0] - a[0]) / la, (b[1] - a[1]) / la],
      v: P2 = [(c[0] - b[0]) / lb, (c[1] - b[1]) / lb];
    const theta = Math.acos(
      Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])),
    );
    const t = radius * Math.tan(theta / 2),
      sign = Math.sign(u[0] * v[1] - u[1] * v[0]);
    if (!sign) {
      points.push(b);
      continue;
    }
    tangents[i] = t;
    if (t > la + 1e-9 || t > lb + 1e-9) valid = false;
    const start: P2 = [b[0] - u[0] * t, b[1] - u[1] * t];
    const center: P2 = [
      start[0] - u[1] * sign * radius,
      start[1] + u[0] * sign * radius,
    ];
    const alpha = Math.atan2(start[1] - center[1], start[0] - center[0]);
    points.push(start);
    for (let k = 1; k <= 12; k++)
      points.push([
        center[0] + radius * Math.cos(alpha + (sign * theta * k) / 12),
        center[1] + radius * Math.sin(alpha + (sign * theta * k) / 12),
      ]);
    length += radius * theta - 2 * t;
  }
  points.push(vertices.at(-1)!);
  for (let i = 0; i < dimensions.length; i++)
    if (tangents[i] + tangents[i + 1] > dimensions[i] + 1e-9) valid = false;
  return {
    vertices,
    points,
    length,
    mandrel: vertices.length > 2 ? mandrel : 0,
    radius,
    dimensions,
    angle: bend,
    valid,
  };
}
export function anchorageLengths(phi: number, fck: number, goodBond: boolean) {
  const fyd = 500 / 1.15,
    fctd = (0.7 * 0.3 * fck ** (2 / 3)) / 1.5;
  const fbd = 2.25 * (goodBond ? 1 : 0.7) * fctd;
  const basic = (phi * fyd) / (4 * fbd) / 1000;
  return {
    fbd,
    basic,
    lbd: Math.ceil(Math.max(basic, (10 * phi) / 1000, 0.1) * 100) / 100,
    // 100% lapped at one section, alpha6=1.5; other alpha factors=1.
    lap: Math.ceil(Math.max(1.5 * basic, (15 * phi) / 1000, 0.2) * 100) / 100,
  };
}
export function splitStraight(length: number, stock: number, lap: number) {
  if (stock <= lap) return { segments: 1, length, fit: false };
  const segments = Math.max(
    1,
    Math.ceil((length - lap) / (stock - lap) - 1e-10),
  );
  return {
    segments,
    length: (length + (segments - 1) * lap) / segments,
    fit: true,
  };
}
/** Integer maximum in cm; the number and exact positions follow this limit. */
export function roundPlotDistribution(
  length: number,
  axis: number,
  maximum: number,
  minimum = 0,
) {
  const integer = Math.floor(maximum * 100 + 1e-8);
  const usual = Math.floor(integer / 5) * 5;
  const cm = usual >= Math.max(1, minimum * 100) ? usual : integer;
  if (cm < 1 || cm / 100 + 1e-10 < minimum)
    throw Error(
      "Aucun espacement entier compatible avec la limite calculée et l’espacement libre : revoir la section ou le diamètre.",
    );
  const layout = barDistribution(length, axis, cm / 100);
  if (layout.count > 1 && layout.pitch + 1e-10 < minimum)
    throw Error(
      "Espacement libre insuffisant sur la longueur disponible : revoir le diamètre ou la géométrie.",
    );
  return { ...layout, nominalCm: cm };
}
export function retainingPlotContext(m: RetainingModel) {
  const length = m.plan?.plotLength ?? Math.min(6, m.geometry.length);
  const f = (n: number) =>
    n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  return [
    "Un plot est un tronçon du voile avec la portion correspondante de semelle. Il sert à organiser le bétonnage et le métré des armatures ; les joints et la continuité des aciers sont définis au projet.",
    `Longueur totale du mur : ${f(m.geometry.length)} m. Longueur du plot étudié : ${f(length)} m. Les quantités d’armatures et les masses sont données pour ce seul plot, et non pour le mur entier.`,
    "La longueur du plot est une donnée de phasage à valider ; elle n’est pas une prescription de l’Eurocode. Le plan de joints et le traitement des tronçons restants doivent être définis avant exécution.",
  ];
}
export function retainingPlotDetailing(m: RetainingModel, r: RCResult) {
  if (
    !["t", "l"].includes(m.geometry.type) ||
    !r.geo.ok ||
    !r.reinforcement.sections?.length
  )
    throw Error(
      "Un plot T/L nécessite un calcul géotechnique favorable et des armatures actualisées.",
    );
  const g = m.geometry,
    B = g.toe + g.stem + g.heel,
    H = g.base + g.height,
    phi = m.detailing.phi;
  const s = schedules(r),
    rule = transverseRules(retainingTransverseDetail(m, r));
  const offset = Math.max(...s.sections.map((v) => v.links?.offset_mm ?? 0));
  const coverStem = m.detailing.coverStem ?? m.detailing.cover,
    coverBase = m.detailing.coverBase ?? m.detailing.cover;
  const a = (coverStem + offset + phi / 2) / 1000,
    ab = (coverBase + offset + phi / 2) / 1000,
    abh = ab + phi / 1000,
    ah = a + phi / 1000;
  const length = m.plan?.plotLength ?? Math.min(6, g.length),
    stock = m.plan?.stockLength ?? 12;
  const good = anchorageLengths(phi, m.materials.fck, true),
    poor = anchorageLengths(phi, m.materials.fck, false);
  const bars: PlotBar[] = [];
  const minimumPitch =
    (phi + Math.max(phi, 20, m.detailing.aggregate + 5)) / 1000;
  const distribute = (length: number, axis: number, maximum: number) =>
    roundPlotDistribution(length, axis, maximum, minimumPitch);
  const add = (
    zone: string,
    role: string,
    dia: number,
    count: number,
    pitch: number,
    shape: BarShape,
    extra: Partial<PlotBar> = {},
  ) => {
    const safeLength = Number.isFinite(shape.length) ? shape.length : 0;
    const bar: PlotBar = {
      mark: `R${bars.length + 1}`,
      zone,
      role,
      phi: dia,
      count,
      pitch,
      nominalSpacingCm: Math.ceil(pitch * 100 - 1e-8),
      shape,
      total: count * safeLength,
      mass: count * safeLength * nominalMass[dia],
      fit:
        shape.valid &&
        Number.isFinite(shape.length) &&
        shape.length <= stock + 1e-8,
      segments: 1,
      ...extra,
    };
    bars.push(bar);
    return bar;
  };
  const straight = (
    zone: string,
    role: string,
    count: number,
    pitch: number,
    full: number,
    lap: number,
    extra: Partial<PlotBar> = {},
  ) => {
    const cut = splitStraight(full, stock, lap);
    return add(
      zone,
      role,
      phi,
      count * cut.segments,
      pitch,
      barShape(
        [
          [0, 0],
          [cut.length, 0],
        ],
        phi,
      ),
      {
        ...extra,
        segments: cut.segments,
        fit: cut.fit && extra.fit !== false,
        comment:
          cut.segments > 1
            ? `${cut.segments} tronçons/file ; recouvrement ${lap.toFixed(2).replace(".", ",")} m`
            : extra.comment,
      },
    );
  };
  const along = (pitch: number, axis = Math.max(a, ab)) =>
    distribute(length, axis, pitch / 1000);
  const stemMarks: string[] = [];
  for (const [rear, vertical] of [
    [true, s.primary.main],
    [false, s.opposite.opposite],
  ] as const) {
    const zone = rear ? "Voile amont" : "Voile aval",
      y = rear ? g.toe + g.stem - a : g.toe + a;
    const q = along(vertical.spacing);
    const main = straight(
      zone,
      "Verticales",
      q.count,
      q.pitch,
      g.height - a,
      good.lap,
      {
        nominalSpacingCm: q.nominalCm,
        cross: [
          [y, g.base],
          [y, H - a],
        ],
        fit: g.height - a > good.lap,
      },
    );
    // Choose the side with sufficient physical room. The bend radius and its
    // development are accounted for; never shorten a demand to make it fit.
    const direction = rear ? 1 : g.toe - a > good.lbd ? -1 : 1;
    const leg = Math.max(0.15, good.lbd - (g.base - ab)); // centre-line demand, with circular correction below
    const radius = ((phi <= 16 ? 5 : 8) * phi) / 2000;
    const horizontal = Math.max(leg + radius * (2 - Math.PI / 2), radius * 2);
    const vertices: P2[] = [
      [y + direction * horizontal, ab],
      [y, ab],
      [y, g.base + good.lap],
    ];
    const shape = barShape(vertices, phi);
    const inside = shape.points.every(
      ([yy, z]) =>
        yy >= ab - 1e-9 &&
        yy <= B - ab + 1e-9 &&
        z >= ab - 1e-9 &&
        z <= H - a + 1e-9,
    );
    const starter = add(zone, "Attentes en L", phi, q.count, q.pitch, shape, {
      nominalSpacingCm: q.nominalCm,
      cross: shape.points,
      fit:
        inside &&
        shape.valid &&
        Number.isFinite(shape.length) &&
        shape.length <= stock,
      comment: `l0 = ${good.lap.toFixed(2).replace(".", ",")} m ; lbd = ${good.lbd.toFixed(2).replace(".", ",")} m`,
    });
    const levels = distribute(
      g.height,
      ah,
      s.horizontal.secondary.spacing / 1000,
    );
    const horizontalBar = straight(
      zone,
      "Horizontales intérieures",
      levels.count,
      levels.pitch,
      length - 2 * a,
      poor.lap,
      {
        nominalSpacingCm: levels.nominalCm,
        dots: Array.from({ length: levels.count }, (_, i) => i).map(
          (i) =>
            [
              rear ? y - phi / 1000 : y + phi / 1000,
              g.base + levels.start + i * levels.pitch,
            ] as P2,
        ),
      },
    );
    stemMarks.push(main.mark, starter.mark, horizontalBar.mark);
  }
  // Pins enclose the two vertical layers. The 135° hooks have straight tails
  // >= max(5phi,50mm), measured AFTER the circular tangency.
  const dp = rule.phi,
    rp = (5 * dp) / 2000,
    tail = Math.max((5 * dp) / 1000, 0.05),
    tangent = rp * Math.tan((3 * Math.PI) / 8);
  const span = g.stem - 2 * (coverStem / 1000 + dp / 2000),
    h = (tail + tangent) / Math.SQRT2;
  const pin = barShape(
    [
      [h, h],
      [0, 0],
      [span, 0],
      [span - h, h],
    ],
    dp,
    135,
  );
  const nx = distribute(length, a, rule.sx),
    nz = distribute(g.height, a, rule.sy);
  const pins = add(
    "Voile",
    "Épingles 135°",
    dp,
    nx.count * nz.count,
    nz.pitch,
    pin,
    {
      nominalSpacingCm: nz.nominalCm,
      nominalXSpacingCm: nx.nominalCm,
      cross: pin.points.map(([y, z]) => [
        g.toe + coverStem / 1000 + dp / 2000 + y,
        g.base + g.height * 0.55 + z,
      ]),
      fit: pin.valid && Number.isFinite(pin.length) && h <= g.height / 2,
      comment: `${((nx.count * nz.count) / (length * g.height)).toFixed(2).replace(".", ",")} /m² ; x ≤ ${String(rule.sx).replace(".", ",")} m`,
    },
  );
  const foundationMarks: string[] = [];
  for (const [name, start, end, normalUpper] of [
    ["Talon", g.toe + g.stem, B, true],
    ["Patin", 0, g.toe, false],
  ] as const) {
    if (end - start <= 2 * ab) continue;
    for (const upper of [normalUpper, !normalUpper]) {
      const selected = s.face(name, upper);
      if (!selected) continue;
      const z = upper ? g.base - ab : ab,
        q = along(selected.spacing, ab);
      const demand = upper ? poor : good;
      let vertices: P2[],
        comment = "";
      if (name === "Talon") {
        const target = g.toe - demand.lbd; // beyond the DOWNSTREAM face
        if (target >= ab)
          vertices = [
            [end - ab, z],
            [target, z],
          ];
        else {
          const radius = ((phi <= 16 ? 5 : 8) * phi) / 2000;
          const y = ab,
            vertical = Math.max(
              (5 * phi) / 1000,
              demand.lbd -
                Math.max(0, g.toe - ab - radius) -
                (Math.PI * radius) / 2,
            );
          vertices = [
            [end - ab, z],
            [y, z],
            [y, z + (upper ? -1 : 1) * (radius + vertical)],
          ];
          comment =
            "Retour après traversée du voile ; pression sous coude à justifier";
        }
      } else
        vertices = [
          [start + ab, z],
          [g.toe + g.stem + demand.lbd, z],
        ]; // beyond UPSTREAM face
      const shape = barShape(vertices, phi);
      const fit = shape.points.every(
        ([y, zz]) =>
          y >= ab - 1e-9 &&
          y <= B - ab + 1e-9 &&
          zz >= ab - 1e-9 &&
          zz <= g.base - ab + 1e-9,
      );
      const transverse = add(
        `${name} ${upper ? "sup." : "inf."}`,
        "Transversales",
        phi,
        q.count,
        q.pitch,
        shape,
        {
          nominalSpacingCm: q.nominalCm,
          cross: shape.points,
          fit:
            fit &&
            shape.valid &&
            Number.isFinite(shape.length) &&
            shape.length <= stock,
          comment:
            comment ||
            `lbd = ${demand.lbd.toFixed(2).replace(".", ",")} m au-delà du nu opposé`,
        },
      );
      const section = s.sections
        .filter((v) => v.label.startsWith(name))
        .reduce((v, w) =>
          v.secondary.area_mm2 >= w.secondary.area_mm2 ? v : w,
        );
      const across = distribute(
        end - start,
        abh,
        section.secondary.spacing / 1000,
      );
      const longitudinal = straight(
        `${name} ${upper ? "sup." : "inf."}`,
        "Longitudinales",
        across.count,
        across.pitch,
        length - 2 * ab,
        poor.lap,
        {
          nominalSpacingCm: across.nominalCm,
          dots: Array.from({ length: across.count }, (_, i) => i).map(
            (i) =>
              [
                start + across.start + i * across.pitch,
                z + ((upper ? -1 : 1) * phi) / 1000,
              ] as P2,
          ),
        },
      );
      foundationMarks.push(transverse.mark, longitudinal.mark);
    }
  }
  // U closures at both longitudinal ends of the stem; overlap is not taken as
  // an anchorage reduction. These bars belong to the schedule, not a catalogue.
  const returnLeg = Math.max(poor.lbd, (4 * phi) / 1000),
    width = g.stem - 2 * a;
  const u = barShape(
    [
      [returnLeg, 0],
      [0, 0],
      [0, width],
      [returnLeg, width],
    ],
    phi,
  );
  const levels = distribute(
    g.height,
    ah,
    s.horizontal.secondary.spacing / 1000,
  );
  add(
    "Rives du voile",
    "Cavaliers en U",
    phi,
    2 * levels.count,
    levels.pitch,
    u,
    {
      nominalSpacingCm: levels.nominalCm,
      fit: u.valid && Number.isFinite(u.length) && returnLeg <= length - 2 * a,
      comment: "Deux rives ; maintien des nappes",
    },
  );
  const masses = Object.entries(nominalMass)
    .map(([dia, unit]) => ({
      phi: Number(dia),
      unit,
      length: bars
        .filter((b) => b.phi === Number(dia))
        .reduce((s, b) => s + b.total, 0),
      mass: bars
        .filter((b) => b.phi === Number(dia))
        .reduce((s, b) => s + b.mass, 0),
    }))
    .filter((v) => v.length > 0);
  const totalMass = bars.reduce((s, b) => s + b.mass, 0);
  const wallSteel = bars
    .filter((b) => b.role === "Verticales")
    .reduce(
      (sum, b) => sum + (Math.PI * phi ** 2) / 4 / Math.max(b.pitch, 1e-9),
      0,
    );
  const denseLayout = wallSteel > 0.02 * 1e6 * g.stem;
  const excessiveSteel = wallSteel > 0.04 * 1e6 * g.stem;
  if (excessiveSteel)
    for (const bar of bars.filter((b) => b.zone.startsWith("Voile")))
      bar.fit = false;
  const issues = [
    ...(excessiveSteel
      ? [
          "Armatures du voile après choix des espacements : maximum 4 % dépassé, section à revoir.",
        ]
      : []),
    ...(denseLayout || s.sections.some((v) => v.links?.dense)
      ? [
          "Taux d’acier élevé : cadres fermés à compléter ; métré partiel des maintiens.",
        ]
      : []),
    "Nœud en moment d’ouverture : poussée au vide et confinement à justifier par un modèle de bielles-tirants.",
    "Pression du béton sous les coudes (§8.3, éq. 8.1) et armatures des zones de recouvrement (§8.7.4) à justifier.",
    ...bars
      .filter((b) => !b.fit)
      .map(
        (b) =>
          `${b.mark} : forme/ancrage ou longueur commerciale incompatible ; détail à revoir.`,
      ),
  ];
  const hypotheses = [
    ...(!m.plan?.plotLength
      ? [
          `Plot ${length} m : hypothèse par défaut à valider (découpage constructif, non imposé par l’EC2).`,
        ]
      : []),
    ...(!m.plan?.exposure
      ? [
          "Exposition XC2 : hypothèse par défaut à valider ; agressivité, gel et chlorures à caractériser.",
        ]
      : []),
    ...(!m.plan?.coverConfirmed
      ? [
          `Enrobages voile ${coverStem} / semelle ${coverBase} mm : hypothèse par défaut à valider pour l’exposition et le support.`,
        ]
      : []),
    ...(!m.plan?.stockLength
      ? ["Barres commerciales 12 m : hypothèse par défaut à valider."]
      : []),
    "Acier B500B : ductilité et certificats fournisseur à confirmer.",
  ];
  return {
    bars,
    masses,
    totalMass,
    massPerMetre: totalMass / length,
    issues,
    hypotheses,
    length,
    stock,
    B,
    H,
    a,
    ah,
    ab,
    coverStem,
    coverBase,
    good,
    poor,
    stemMarks,
    foundationMarks,
    pins,
    constructionReady: false as const,
  };
}
export type RetainingPlotDetailing = ReturnType<typeof retainingPlotDetailing>;
