import {
  drawing,
  type PlanMetadata,
  type RCPlan,
  type PlanPrimitive,
} from "./plans";
import type { Pen } from "./distribution-plan";

export const planDecimal = (n: number, digits = 2) =>
  n
    .toLocaleString("fr-FR", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
    .replace(/[\u00a0\u202f]/g, " ");
export type ScheduleBar = {
  mark: string;
  role: string;
  count: number | null;
  phi: number;
  spacing?: string;
  length: number | null;
  points?: [number, number][];
  dimensions?: number[];
  mandrel?: number;
  comment?: string;
};
const massPerMetre = (phi: number) =>
  ((Math.PI * (phi / 1000) ** 2) / 4) * 7850;
export function planWrap(s: string, width: number, size = 2.4): string[] {
  const advance = (t: string) =>
    Array.from(t).reduce(
      (n, c) =>
        n +
        (/[MW@]/.test(c) ? 0.95 : /[ilI.,:;'! ]/.test(c) ? 0.28 : 0.59) * size,
      0,
    );
  const result: string[] = [];
  let line = "";
  for (const word of s.split(/\s+/)) {
    if (line && advance(`${line} ${word}`) > width) {
      result.push(line);
      line = "";
    }
    if (advance(word) > width) {
      for (const c of word) {
        if (advance(line + c) > width) {
          result.push(line);
          line = "";
        }
        line += c;
      }
    } else line += (line ? " " : "") + word;
  }
  if (line) result.push(line);
  return result;
}
export function markCircle(
  d: Pen,
  mark: string,
  x: number,
  y: number,
  radius = 3.1,
) {
  d.circle(x, y, radius, "TEXT");
  d.text(x, y, mark, mark.length > 3 ? 1.7 : 2.2, undefined, "center");
}
function cell(
  d: Pen,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  size = 2.3,
) {
  const rows = planWrap(text, width - 3, size);
  if (rows.length * size * 1.2 > height - 1)
    throw Error(`Texte trop long dans la nomenclature : ${text}`);
  rows.forEach((s, i) =>
    d.text(
      x + width / 2,
      y + height / 2 + (i - (rows.length - 1) / 2) * size * 1.2,
      s,
      size,
      undefined,
      "center",
    ),
  );
}
export function technicalNotes(d: Pen, notes: string[], top = 145) {
  d.line(
    [
      [10, top],
      [287, top],
    ],
    "FRAME",
  );
  d.text(14, top + 5, "PRESCRIPTIONS TECHNIQUES", 2.7);
  const columns = [14, 153],
    width = 130,
    end = 175;
  let col = 0,
    y = top + 10;
  for (const note of notes) {
    const rows = planWrap(note, width - 5, 2.2),
      height = rows.length * 2.7;
    if (y + height > end) {
      col++;
      y = top + 10;
    }
    if (col > 1 || y + height > end)
      throw Error("Prescriptions trop longues pour le cartouche technique.");
    d.plan.items.push({
      kind: "circle",
      x: columns[col] + 0.6,
      y: y - 0.1,
      r: 0.55,
      layer: "TEXT",
      filled: true,
    });
    rows.forEach((line, i) => d.text(columns[col] + 4, y + i * 2.7, line, 2.2));
    y += height + 1.5;
  }
}
export function standardSheet(
  title: string,
  number: string,
  meta: PlanMetadata,
  scale: string,
  folio: number,
  total: number,
): Pen {
  const override = meta.sheetOverrides?.[number];
  title = override?.title.trim() || title;
  number = override?.number.trim() || number;
  const d = drawing(title, number, scale, meta);
  d.plan.items.length = 0;
  (d.plan as RCPlan).footer = "embedded";
  d.rect(10, 10, 277, 190, "FRAME");
  d.line(
    [
      [10, 178],
      [287, 178],
    ],
    "FRAME",
  );
  const xs = [10, 61, 151, 199, 244, 287];
  for (const x of xs.slice(1, -1))
    d.line(
      [
        [x, 178],
        [x, 200],
      ],
      "FRAME",
    );
  const cells = [
    [
      meta.organization || "Bureau d’études",
      `Projet : ${meta.projectReference || "à renseigner"}`,
      `Auteur : ${meta.author || "à renseigner"}`,
    ],
    [meta.project, title, "Plan non libéré pour exécution"],
    ["A4 paysage · cadre 10 mm", scale, `Date : ${meta.date}`],
    [
      `Dessiné : ${meta.author || "—"}`,
      `Vérifié : ${meta.checkedBy || "à renseigner"}`,
      `Indice : ${meta.revision || "A"}`,
    ],
    [`Plan ${number}`, `Folio ${folio}/${total}`, "CaliSigma Structural"],
  ];
  cells.forEach((rows, i) =>
    rows.forEach((text, j) => {
      const lines = planWrap(
        text,
        xs[i + 1] - xs[i] - 4,
        j === 0 && i === 1 ? 2.4 : 2.1,
      );
      // Long metadata is wrapped, never allowed to paint over its neighbour.
      lines
        .slice(0, 2)
        .forEach((s, k) =>
          d.text(
            xs[i] + 2,
            181 + j * 6.1 + k * 2.4,
            k === 1 && lines.length > 2 ? s.slice(0, -1) + "…" : s,
            j === 0 && i === 1 ? 2.4 : 2.1,
          ),
        );
    }),
  );
  return d;
}
export function drawSchedule(d: Pen, rows: ScheduleBar[], context: string) {
  d.text(14, 16, "Nomenclature des armatures par repère", 3.6);
  d.text(14, 22, context, 2.4);
  const widths = [16, 48, 34, 24, 53, 18, 28, 30, 26],
    xs = [10];
  widths.forEach((w) => xs.push(xs.at(-1)! + w));
  const header = 26,
    rh = 7.6,
    bottom = 36 + rows.length * rh;
  if (rows.length > 16)
    throw Error("Fractionner la nomenclature avant de dessiner la feuille.");
  for (const x of xs)
    d.line(
      [
        [x, header],
        [x, bottom],
      ],
      "DIMENSIONS",
    );
  for (const y of [
    header,
    ...Array.from({ length: rows.length + 1 }, (_, i) => 36 + i * rh),
  ])
    d.line(
      [
        [10, y],
        [287, y],
      ],
      "DIMENSIONS",
    );
  [
    "Repère",
    "Élément / Rôle",
    "Nomenclature",
    "Espacement (cm)",
    "Forme cotée¹",
    "Nombre",
    "L. unitaire (m)",
    "L. totale (m)",
    "Masse (kg)",
  ].forEach((s, i) => cell(d, s, xs[i], header, widths[i], 10, 2.4));
  let mass = 0,
    incomplete = false;
  rows.forEach((b, i) => {
    const y = 36 + i * rh,
      known = b.count !== null && b.length !== null;
    if (!known) incomplete = true;
    const total = known ? b.count! * b.length! : null,
      weight = total === null ? null : total * massPerMetre(b.phi);
    if (weight !== null) mass += weight;
    const values = [
      "",
      b.role,
      b.count === null ? `HA${b.phi} · à définir` : `${b.count} HA${b.phi}`,
      b.spacing || "—",
      "",
      b.count === null ? "À définir" : String(b.count),
      b.length === null ? "À définir" : planDecimal(b.length),
      total === null ? "—" : planDecimal(total),
      weight === null ? "—" : planDecimal(weight, 1),
    ];
    markCircle(d, b.mark, xs[0] + widths[0] / 2, y + rh / 2, 2.8);
    values.forEach((s, j) => {
      if (j !== 0 && j !== 4)
        cell(d, s, xs[j], y, widths[j], rh, j === 1 ? 2.1 : 2.35);
    });
    const pts = b.points || [
      [0, 0],
      [b.length ?? 0.5, 0],
    ];
    const xx = pts.map((p) => p[0]),
      yy = pts.map((p) => p[1]),
      minX = Math.min(...xx),
      minY = Math.min(...yy),
      dx = Math.max(...xx) - minX,
      dy = Math.max(...yy) - minY;
    const k = Math.min(43 / Math.max(dx, 0.01), 2.6 / Math.max(dy, 0.01));
    d.line(
      pts.map(([x, z]) => [
        xs[4] + (widths[4] - dx * k) / 2 + (x - minX) * k,
        y + 0.9 + (z - minY) * k,
      ]),
      "STEEL",
    );
    const dims = b.dimensions ?? (b.length === null ? [] : [b.length]);
    d.text(
      xs[4] + widths[4] / 2,
      y + 5.5,
      (dims.length
        ? dims.map((n) => planDecimal(n)).join(" / ")
        : "Débit à définir") + (b.mandrel ? ` ; D${b.mandrel}` : ""),
      2.05,
      undefined,
      "center",
    );
  });
  d.text(
    14,
    165,
    `${incomplete ? "Masse partielle" : "Masse des pièces représentées"} : ${planDecimal(mass, 1)} kg`,
    2.7,
  );
  d.text(
    14,
    171,
    "¹ Cotes à l’axe en m ; D = mandrin en mm. Longueurs au centième ; totaux et masses avant arrondi.",
    2.1,
  );
  d.text(
    14,
    175,
    "Longueurs hors ancrages/recouvrements non définis : voir les prescriptions de la première feuille.",
    2.1,
  );
}
export function standardPlanPairs(
  title: string,
  number: string,
  meta: PlanMetadata,
  rows: ScheduleBar[],
  context: string,
  notes: string[],
  paint: (d: Pen, rows: ScheduleBar[]) => void,
  scale = "Vues cotées",
): RCPlan[] {
  const parts = Math.max(1, Math.ceil(rows.length / 16)),
    out: RCPlan[] = [];
  for (let index = 0; index < parts; index++) {
    const part = rows.slice(index * 16, (index + 1) * 16),
      suffix = parts > 1 ? ` · tranche ${index + 1}/${parts}` : "";
    const first = standardSheet(
      title + suffix,
      index === 0 ? number : `${number}-${index + 1}`,
      meta,
      scale,
      index * 2 + 1,
      parts * 2,
    );
    paint(first, part);
    technicalNotes(first, notes);
    out.push(first.plan);
    const second = standardSheet(
      title + suffix,
      index === 0 ? `${number}-N` : `${number}-${index + 1}-N`,
      meta,
      "Nomenclature",
      index * 2 + 2,
      parts * 2,
    );
    drawSchedule(second, part, context + suffix);
    out.push(second.plan);
  }
  return out;
}
/** Move an existing measured view without changing its scale or its geometry. */
export function copyPlanView(
  d: Pen,
  source: RCPlan,
  select: (p: PlanPrimitive) => boolean,
  dx = 0,
  dy = 0,
) {
  for (const item of source.items.filter(select))
    d.plan.items.push(
      item.kind === "text" || item.kind === "circle"
        ? { ...item, x: item.x + dx, y: item.y + dy }
        : { ...item, points: item.points.map(([x, y]) => [x + dx, y + dy]) },
    );
}
/** Nominal integer maximum only when the original positions and count fit it. */
export function integerSpacing(pitchM: number, maximumM: number) {
  const cm = Math.ceil(pitchM * 100 - 1e-8);
  return cm <= maximumM * 100 + 1e-8
    ? `≤ ${cm}`
    : `≈ ${planDecimal(pitchM * 100, 1)}`;
}
