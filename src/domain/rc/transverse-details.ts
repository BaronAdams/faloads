import { drawing, type PlanMetadata } from "./plans";
export type TransverseDetail = {
  phi: number;
  verticalPhi: number;
  horizontalPhi: number;
  required: boolean;
  dense: boolean;
  thickness: number;
  cover: number;
  verticalSpacing: number;
  horizontalSpacing: number;
  fck: number;
  fyk: number;
};
export function transverseRules(s: TransverseDetail) {
  const phi = [6, 8, 10, 12, 14, 16].find(
    (v) => v >= Math.max(6, s.phi, s.verticalPhi / 4),
  )!;
  // Keep pins at intersections; each pitch is <= 0.5 m, hence density >= 4/m².
  const sx = s.dense
    ? s.verticalSpacing
    : s.verticalSpacing * Math.max(1, Math.floor(0.5 / s.verticalSpacing));
  const maximum = s.dense
    ? 0.6 * Math.min((20 * s.verticalPhi) / 1000, s.thickness, 0.4)
    : 0.5;
  const sy =
    s.horizontalSpacing * Math.floor((maximum + 1e-10) / s.horizontalSpacing);
  // Dense frames can have an independent vertical pitch when the horizontal mesh is wider.
  const pitch = sy > 0 ? sy : Math.floor(maximum * 100) / 100;
  const fctd = (0.7 * 0.3 * s.fck ** (2 / 3)) / 1.5;
  const lbd = Math.max(
    ((s.horizontalPhi / 1000) * (s.fyk / 1.15)) / (4 * 2.25 * fctd),
    (10 * s.horizontalPhi) / 1000,
    0.1,
  );
  return {
    phi,
    sx,
    sy: pitch,
    density: 1 / (sx * pitch),
    mandrel: 4 * phi,
    tail: Math.max(10 * phi, 75),
    returnLength: lbd,
    fitting:
      s.thickness * 1000 - 2 * s.cover - phi >= 5 * phi &&
      s.thickness * 1000 -
        2 *
          (s.cover +
            (s.required ? phi : 0) +
            s.verticalPhi +
            s.horizontalPhi / 2) >=
        5 * s.horizontalPhi,
  };
}
type Pen = ReturnType<typeof drawing>;
/** Measured polylines, same geometry in the canvas/PDF/DXF. */
export function drawU(
  d: Pen,
  x: number,
  y: number,
  width: number,
  length: number,
  angle = 0,
  dash = false,
) {
  const cs = Math.cos(angle),
    sn = Math.sin(angle);
  const p = (a: number, b: number): [number, number] => [
    x + cs * a - sn * b,
    y + sn * a + cs * b,
  ];
  d.line(
    [
      p(length, -width / 2),
      p(width / 3, -width / 2),
      p(0, -width / 4),
      p(0, width / 4),
      p(width / 3, width / 2),
      p(length, width / 2),
    ],
    "STIRRUPS",
    dash,
  );
}
export function drawPin(d: Pen, x: number, y: number, span: number, angle = 0) {
  const cs = Math.cos(angle),
    sn = Math.sin(angle),
    h = Math.min(1.8, span / 4);
  const p = (a: number, b: number): [number, number] => [
    x + cs * a - sn * b,
    y + sn * a + cs * b,
  ];
  d.line(
    [
      p(h, -span / 2 + h),
      p(0, -span / 2),
      p(-h, -span / 2 + h),
      p(-h, span / 2 - h),
      p(0, span / 2),
      p(h, span / 2 - h),
    ],
    "STIRRUPS",
  );
}
export function drawTieWire(d: Pen, x: number, y: number) {
  d.line(
    [
      [x - 0.5, y - 0.5],
      [x + 0.5, y + 0.5],
    ],
    "STIRRUPS",
  );
  d.line(
    [
      [x - 0.5, y + 0.5],
      [x + 0.5, y - 0.5],
    ],
    "STIRRUPS",
  );
}
export function transversePlan(
  s: TransverseDetail,
  meta: PlanMetadata,
  number = "BA-VD",
) {
  const r = transverseRules(s),
    d = drawing(
      "Armatures de rive et de maintien — détails",
      number,
      "Détails non à l’échelle",
      meta,
    );
  const text = d.text,
    f = (n: number) => Number(n.toFixed(2)).toLocaleString("fr-FR");
  text(15, 31, "U · CAVALIERS AUX RIVES LIBRES", 3.2);
  drawU(d, 22, 56, 22, 42);
  text(
    15,
    79,
    `HA${s.horizontalPhi} · retours droits ≥ ${f(r.returnLength)} m`,
    2.5,
  );
  text(15, 86, "À chaque niveau des horizontales, aux rives libres.", 2.3);
  text(15, 93, "Mandrin et encombrement à contrôler au nœud.", 2.3);
  text(110, 31, "E · ÉPINGLES ENTRE LES NAPPES", 3.2);
  drawPin(d, 137, 55, 25);
  text(
    110,
    79,
    s.required
      ? `HA${r.phi} · pas x ≤ ${f(r.sx * 100)} cm`
      : "Dispense des épingles courantes dans ce cas.",
    2.4,
  );
  text(
    110,
    86,
    s.required
      ? `Pas vertical ≤ ${f(r.sy * 100)} cm · ${f(r.density)} /m²`
      : "φv ≤ 16 mm et cnom > 2φv ; hors zones denses.",
    2.3,
  );
  text(110, 93, `Mandrin ≥ ${r.mandrel} mm · retour ≥ ${r.tail} mm`, 2.3);
  text(207, 31, "C · CADRES DES ZONES DENSES", 3.2);
  d.rect(218, 43, 42, 24, "STIRRUPS");
  drawPin(d, 239, 55, 20);
  text(
    207,
    79,
    s.dense
      ? `HA${r.phi} · pas vertical ≤ ${f(r.sy * 100)} cm`
      : "À prévoir lorsque As,v > 0,02Ac.",
    2.4,
  );
  text(207, 86, "Maintenir chaque barre intermédiaire par épingle.", 2.2);
  text(207, 93, "Pas réduit conservé sur toute la hauteur représentée.", 2.1);
  text(15, 113, "VJ · LIAISON AUX JONCTIONS", 3.2);
  d.line(
    [
      [24, 128],
      [45, 147],
      [66, 128],
    ],
    "STIRRUPS",
    true,
  );
  text(15, 159, "Cavalier en V : position de principe au raccord.", 2.3);
  text(15, 166, "Efforts, diamètre et ancrages du nœud à justifier.", 2.3);
  text(110, 113, "L · LIGATURES D’ASSEMBLAGE", 3.2);
  d.line(
    [
      [117, 136],
      [160, 136],
    ],
    "STEEL",
  );
  d.line(
    [
      [138, 121],
      [138, 150],
    ],
    "COMPRESSION",
  );
  drawTieWire(d, 138, 136);
  text(110, 159, "Aux croisements nécessaires au maintien des nappes.", 2.2);
  text(
    110,
    166,
    "Fil de ligature : aucune résistance structurelle créditée.",
    2.1,
  );
  text(207, 113, "CONDITIONS DE MISE EN PLACE", 3.2);
  text(207, 124, `Enrobage de l’armature extérieure : ${f(s.cover)} mm`, 2.25);
  text(207, 132, `Épaisseur minimale considérée : ${f(s.thickness)} m`, 2.25);
  text(
    207,
    140,
    r.fitting
      ? "Encombrement transversal du mandrin compatible."
      : "Encombrement insuffisant : détail à reprendre.",
    2.15,
  );
  text(207, 148, "EC2 §8.3, §8.5, §9.5.3 et §9.6.4.", 2.3);
  text(207, 156, "Ancrages et recouvrements à détailler.", 2.3);
  text(207, 164, "Ces armatures ne justifient pas le cisaillement.", 2.15);
  return d.plan;
}
