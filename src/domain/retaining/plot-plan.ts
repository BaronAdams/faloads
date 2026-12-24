import { drawing, type RCPlan } from "../rc/plans";
import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { doubleArrow, type Pen } from "../rc/distribution-plan";
import {
  retainingPlotDetailing,
  retainingPlotContext,
  type RetainingPlotDetailing,
  type PlotBar,
  type P2,
} from "./plot-detailing";
const f = (v: number, n = 2) =>
  v
    .toLocaleString("fr-FR", {
      minimumFractionDigits: n,
      maximumFractionDigits: n,
    })
    .replace(/\u202f|\u00a0/g, " ");
// A conservative Arial estimate keeps labels inside their own reserved cell.
const advance = (s: string, size: number) =>
  Array.from(s).reduce(
    (a, c) =>
      a +
      (/[MW@]/.test(c) ? 0.95 : /[ilI.,:;!' ]/.test(c) ? 0.28 : 0.59) * size,
    0,
  );
function lines(text: string, width: number, size: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (advance(line + " " + word, size) > width && line) {
      out.push(line);
      line = "";
    }
    if (advance(word, size) > width) {
      for (const c of word) {
        if (advance(line + c, size) > width) {
          out.push(line);
          line = "";
        }
        line += c;
      }
    } else line += (line ? " " : "") + word;
  }
  if (line) out.push(line);
  return out;
}
function boxText(
  d: Pen,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size = 2.2,
  center = false,
) {
  let rows = lines(text, w, size);
  while (rows.length * size * 1.25 > h && size > 1.8) {
    size -= 0.1;
    rows = lines(text, w, size);
  }
  const max = Math.max(1, Math.floor(h / (size * 1.25)));
  if (rows.length > max) {
    rows = rows.slice(0, max);
    rows[max - 1] = rows[max - 1].slice(0, -2) + "…";
  }
  rows.forEach((s, i) =>
    d.text(
      center ? x + w / 2 : x,
      y + size * 0.65 + i * size * 1.25,
      s,
      size,
      undefined,
      center ? "center" : "left",
    ),
  );
}
const route = (d: Pen, p: P2[], layer = "STEEL", dash = false) =>
  d.line(p, layer, dash);
/** Every annotation uses an individual circle, including paired marks. */
function circledMarks(
  d: Pen,
  marks: string[],
  x: number,
  y: number,
  right = false,
  radius = 3.2,
) {
  const step = 2 * radius + 1;
  const first = right ? x - (marks.length - 1) * step : x;
  const left = first - radius - 0.2,
    last = first + (marks.length - 1) * step + radius + 0.2;
  d.polygon(
    [
      [left, y - radius - 0.2],
      [last, y - radius - 0.2],
      [last, y + radius + 0.2],
      [left, y + radius + 0.2],
    ],
    "PAPER",
  );
  marks.forEach((mark, i) => {
    const xx = first + i * step;
    d.circle(xx, y, radius, "TEXT");
    d.text(xx, y, mark, radius < 3 ? 1.8 : 2.3, undefined, "center");
  });
}
export function orderedCalloutLeaders(
  entries: { at: P2; text: string }[],
  right: boolean,
) {
  const ordered = [...entries].sort((a, b) => a.at[1] - b.at[1]);
  const rail =
    (right
      ? Math.max(...entries.map((v) => v.at[0]))
      : Math.min(...entries.map((v) => v.at[0]))) + (right ? 2 : -2);
  return ordered.map((entry, i) => {
    const x = right ? 170 : 27,
      y = 30 + (70 * i) / Math.max(1, ordered.length - 1);
    return {
      ...entry,
      x,
      y,
      points: [
        entry.at,
        [rail, entry.at[1]],
        [
          right
            ? x - (entry.text.split(" / ").length - 1) * 7.4 - 3.2
            : x + (entry.text.split(" / ").length - 1) * 7.4 + 3.2,
          y,
        ],
      ] as P2[],
    };
  });
}
function verticalDim(
  d: Pen,
  x: number,
  y1: number,
  y2: number,
  label: string,
  position = 0.5,
) {
  doubleArrow(d, [x, y1], [x, y2]);
  d.text(x - 2, y1 + (y2 - y1) * position, label, 2.1, undefined, "right");
}
function dimension(d: Pen, x1: number, x2: number, y: number, label: string) {
  doubleArrow(d, [x1, y], [x2, y]);
  d.text((x1 + x2) / 2, y - 2, label, 2.1, undefined, "center");
}
const denominator = (ratio: number) =>
  [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250, 500, 1000].find(
    (n) => n >= ratio,
  ) ?? Math.ceil(ratio / 100) * 100;
function clipped(
  d: Pen,
  points: P2[],
  project: (p: P2) => P2,
  bounds: [number, number, number, number],
  layer: string,
  dash = false,
) {
  const [xmin, xmax, zmin, zmax] = bounds;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]],
      dx = b[0] - a[0],
      dz = b[1] - a[1];
    let lo = 0,
      hi = 1,
      visible = true;
    const p = [-dx, dx, -dz, dz],
      q = [a[0] - xmin, xmax - a[0], a[1] - zmin, zmax - a[1]];
    for (let k = 0; k < 4; k++) {
      if (Math.abs(p[k]) < 1e-12) {
        if (q[k] < 0) visible = false;
        continue;
      }
      const t = q[k] / p[k];
      if (p[k] < 0) lo = Math.max(lo, t);
      else hi = Math.min(hi, t);
    }
    if (visible && lo <= hi)
      route(
        d,
        [
          project([a[0] + lo * dx, a[1] + lo * dz]),
          project([a[0] + hi * dx, a[1] + hi * dz]),
        ],
        layer,
        dash,
      );
  }
}
function cut(d: Pen, m: RetainingModel, data: RetainingPlotDetailing) {
  const g = m.geometry,
    denom = denominator(Math.max((data.B * 1000) / 96, (data.H * 1000) / 76));
  const scale = 1000 / denom,
    x = 49 + (96 - data.B * scale) / 2,
    bottom = 99;
  const p = ([y, z]: P2): P2 => [x + y * scale, bottom - z * scale];
  const profile: P2[] = [
    [0, 0],
    [data.B, 0],
    [data.B, g.base],
    [g.toe + g.stem, g.base],
    [g.toe + g.stem, data.H],
    [g.toe, data.H],
    [g.toe, g.base],
    [0, g.base],
    [0, 0],
  ];
  d.text(14, 15, `Coupe A–A · 1:${denom}`, 3);
  route(d, profile.map(p), "CONCRETE");
  for (const b of data.bars) {
    if (b.cross)
      clipped(
        d,
        b.cross,
        p,
        [0, data.B, 0, data.H],
        b.fit ? "STEEL" : "DEMAND",
        !b.fit,
      );
    for (const dot of b.dots ?? []) {
      const [xx, yy] = p(dot);
      d.circle(
        xx,
        yy,
        Math.max(0.22, (b.phi / 2000) * scale),
        b.fit ? "STEEL" : "DEMAND",
      );
    }
  }
  d.text(x - 2, bottom - data.H * scale - 3, "Aval", 2.3, undefined, "right");
  d.text(
    x + (g.toe + g.stem) * scale + 4,
    bottom - data.H * scale - 3,
    "Amont · terres",
    2.3,
  );
  const left = {
    right: false,
    entries: [
      {
        at: p([g.toe + data.a, g.base + g.height * 0.7]),
        text: data.bars[3].mark,
      },
      {
        at: p(data.bars[5].dots![Math.floor(data.bars[5].dots!.length / 2)]),
        text: data.bars[5].mark,
      },
      {
        at: p([g.toe + data.a, g.base + data.good.lap * 0.4]),
        text: data.bars[4].mark,
      },
    ],
  };
  const right = {
    right: true,
    entries: [
      {
        at: p([g.toe + g.stem - data.a, g.base + g.height * 0.7]),
        text: data.bars[0].mark,
      },
      {
        at: p([g.toe + g.stem / 2, g.base + g.height * 0.55]),
        text: data.pins.mark,
      },
      {
        at: p(data.bars[2].dots![Math.floor(data.bars[2].dots!.length / 2)]),
        text: data.bars[2].mark,
      },
      {
        at: p([g.toe + g.stem - data.a, g.base + data.good.lap * 0.6]),
        text: data.bars[1].mark,
      },
    ],
  };
  for (const [name, upper] of [
    ["Talon", true],
    ["Talon", false],
    ["Patin", true],
    ["Patin", false],
  ] as const) {
    const bars = data.bars.filter(
      (b) => b.zone === `${name} ${upper ? "sup." : "inf."}`,
    );
    if (!bars.length) continue;
    const ymid = name === "Talon" ? (g.toe + g.stem + data.B) / 2 : g.toe / 2;
    (name === "Talon" ? right : left).entries.push({
      at: p([ymid, upper ? g.base - data.ab : data.ab]),
      text: bars.map((b) => b.mark).join(" / "),
    });
  }
  for (const side of [left, right])
    for (const leader of orderedCalloutLeaders(side.entries, side.right)) {
      route(d, leader.points, "DIMENSIONS");
      circledMarks(d, leader.text.split(" / "), leader.x, leader.y, side.right);
    }
  dimension(d, x, x + data.B * scale, 106, `B = ${f(data.B)} m`);
  d.text(
    14,
    112,
    `Patin ${f(g.toe)} m · voile ${f(g.stem)} m · talon ${f(g.heel)} m · cnom voile/semelle ${data.coverStem}/${data.coverBase} mm`,
    2.2,
  );
  const ytop = bottom - data.H * scale;
  verticalDim(
    d,
    x - 7,
    ytop,
    bottom - g.base * scale,
    `H = ${f(g.height)} m`,
    0.6,
  );
  verticalDim(
    d,
    x + data.B * scale + 8,
    bottom - g.base * scale,
    bottom,
    `h = ${f(g.base)} m`,
  );
  dimension(
    d,
    ...([x + g.toe * scale, x + (g.toe + g.stem) * scale] as [number, number]),
    ytop - 6,
    `e = ${f(g.stem)} m`,
  );
  return denom;
}
function node(d: Pen, m: RetainingModel, data: RetainingPlotDetailing) {
  const g = m.geometry,
    extent = Math.max(g.stem + 2 * data.a, Math.min(data.B, 1.2)),
    zmax = g.base + Math.min(data.good.lap + 0.12, g.height);
  const denom = denominator(Math.max((extent * 1000) / 64, (zmax * 1000) / 36)),
    scale = 1000 / denom;
  const xmin = Math.max(0, g.toe - 0.25),
    x = 20,
    bottom = 159;
  const p = ([y, z]: P2): P2 => [x + (y - xmin) * scale, bottom - z * scale];
  d.text(14, 119, `Nœud voile–semelle · 1:${denom}`, 2.6);
  const xmax = Math.min(data.B, xmin + extent);
  route(
    d,
    [
      [xmin, 0],
      [xmax, 0],
      [xmax, g.base],
      [g.toe + g.stem, g.base],
      [g.toe + g.stem, zmax],
    ].map((v) => p(v as P2)),
    "CONCRETE",
  );
  route(
    d,
    [
      [g.toe, zmax],
      [g.toe, g.base],
      [xmin, g.base],
      [xmin, 0],
    ].map((v) => p(v as P2)),
    "CONCRETE",
  );
  for (const b of data.bars.filter((b) => b.cross)) {
    clipped(
      d,
      b.cross!,
      p,
      [xmin, xmax, 0, zmax],
      b.fit ? "STEEL" : "DEMAND",
      !b.fit,
    );
  }
  const xlap = p([g.toe + g.stem, 0])[0] + 5;
  verticalDim(
    d,
    xlap,
    bottom - Math.min(g.base + data.good.lap, zmax) * scale,
    bottom - g.base * scale,
    `${g.base + data.good.lap > zmax ? "l0 requis" : "l0"} = ${f(data.good.lap)} m`,
  );
  const at = p([g.toe + g.stem - data.a, g.base]);
  d.circle(at[0], at[1], 2, "DIMENSIONS");
  d.line([at, [91, 139]], "DIMENSIONS");
  boxText(
    d,
    "Angle en ouverture : poussée au vide et confinement à justifier.",
    91,
    135,
    23,
    16,
    2.1,
  );
  d.text(
    14,
    162,
    "Attentes adjacentes aux verticales, hors du plan de coupe.",
    2.05,
  );
  return denom;
}
function reducedPlan(
  d: Pen,
  m: RetainingModel,
  data: RetainingPlotDetailing,
  upper: boolean,
) {
  const x = 120,
    y = upper ? 125 : 147,
    w = 56,
    h = 10,
    g = m.geometry;
  d.text(
    x,
    y - 4,
    upper ? "Semelle · nappe supérieure" : "Semelle · nappe inférieure",
    2.25,
  );
  d.rect(x, y, w, h);
  const yy = (a: number) => y + h - (a / data.B) * h;
  route(
    d,
    [
      [x, yy(g.toe)],
      [x + w, yy(g.toe)],
    ],
    "CONCRETE",
  );
  route(
    d,
    [
      [x, yy(g.toe + g.stem)],
      [x + w, yy(g.toe + g.stem)],
    ],
    "CONCRETE",
  );
  for (const name of ["Talon", "Patin"]) {
    const group = data.bars.filter(
      (b) => b.zone === `${name} ${upper ? "sup." : "inf."}`,
    );
    if (!group.length) continue;
    const start = name === "Talon" ? g.toe + g.stem : 0,
      end = name === "Talon" ? data.B : g.toe;
    for (const t of [0.2, 0.5, 0.8]) {
      route(
        d,
        [
          [x + w * t, yy(start + 0.03)],
          [x + w * t, yy(end - 0.03)],
        ],
        "STEEL",
      );
      route(
        d,
        [
          [x + 1, yy(start + t * (end - start))],
          [x + w - 1, yy(start + t * (end - start))],
        ],
        "STEEL",
      );
    }
    const center = yy((start + end) / 2);
    circledMarks(
      d,
      group.map((b) => b.mark),
      x + w / 2 - 2.7,
      center,
      false,
      2.2,
    );
  }
  const u = data.bars.find((b) => b.role === "Cavaliers en U")!;
  circledMarks(d, [u.mark], x - 6, y + 2, false, 2.2);
  route(
    d,
    [
      [x + 3, yy(g.toe + 0.03)],
      [x + 1, yy(g.toe + 0.03)],
      [x + 1, yy(g.toe + g.stem - 0.03)],
      [x + 3, yy(g.toe + g.stem - 0.03)],
    ],
    "STEEL",
  );
  doubleArrow(d, [x + 3, y + h + 2], [x + w - 3, y + h + 2]);
  d.text(
    x + w / 2,
    y + h + 5,
    `Longitudinal · Lplot = ${f(data.length)} m`,
    1.9,
    undefined,
    "center",
  );
  doubleArrow(d, [x - 2, y + 1], [x - 2, y + h - 1]);
}
function notes(d: Pen, m: RetainingModel, data: RetainingPlotDetailing) {
  d.text(185, 15, "Notes techniques", 3);
  const texts = [
    ...retainingPlotContext(m),
    `EN 1992-1-1:2004 + annexe nationale applicable ; EN 1997-1. Hors séisme.`,
    `Béton C${m.materials.fck}/${({ 20: 25, 25: 30, 30: 37, 35: 45 } as const)[m.materials.fck]} ; acier B500B, fyk = 500 MPa.`,
    `Exposition ${m.plan?.exposure ?? "XC2"}. Enrobage du voile : ${data.coverStem} mm. Enrobage de la semelle : ${data.coverBase} mm.`,
    `Ancrages : lbd = ${f(data.good.lbd)} m pour les verticales/nappes inférieures ; ${f(data.poor.lbd)} m pour les horizontales/nappes supérieures.`,
    `Recouvrements : l0 = ${f(data.good.lap)} m (verticales), ${f(data.poor.lap)} m (horizontales). Adhérence et confinement à confirmer.`,
    `σsd = fyd = ${f(500 / 1.15, 1)} MPa ; α1…α5 = 1 ; α6 = 1,5 (100 % des barres recouvertes).`,
    `Mandrin minimum : 4Ø si Ø ≤ 16 mm ; 7Ø au-delà. Épingles 135°, queue droite ≥ max(5Ø, 50 mm).`,
    `Épingles ${data.pins.mark} : pas x ≤ ${data.pins.nominalXSpacingCm} cm et z ≤ ${data.pins.nominalSpacingCm} cm ; ${f(data.pins.count / (data.length * m.geometry.height))} /m². Ligatures aux croisements.`,
    `Espacements indiqués : maxima entiers en cm. Les effectifs tiennent compte des enrobages et du pas retenu.`,
    `Stock des barres : ${f(data.stock)} m. Recouvrements inclus dans les quantités ; ligatures et chutes exclues des masses.`,
    "Reprise de bétonnage au-dessus de la semelle : préparation du support et cisaillement d’interface à vérifier.",
    "Assise, drainage et joints à définir au projet. Bêche, barbacanes et chaînage non définis dans cette géométrie.",
    ...data.hypotheses,
    ...data.issues,
  ];
  const width = 97,
    size = 2.15,
    lineHeight = 2.8;
  let y = 21;
  for (const text of texts) {
    const wrapped = lines(text, width, size);
    d.plan.items.push({
      kind: "circle",
      x: 185.5,
      y: y - 0.1,
      r: 0.36,
      layer: "TEXT",
      filled: true,
    });
    for (const row of wrapped) {
      d.text(187, y, row, size);
      y += lineHeight;
    }
    y += 1;
  }
  if (y > 175)
    throw Error(
      "Le bloc de notes techniques dépasse la page : réduire le texte avant export.",
    );
}
function shapeCell(d: Pen, b: PlotBar, x: number, y: number, w: number) {
  const points = b.shape.points,
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const xmin = Math.min(...xs),
    ymin = Math.min(...ys),
    dx = Math.max(...xs) - xmin,
    dy = Math.max(...ys) - ymin;
  const scale = Math.min(
    (w - 8) / Math.max(dx, 0.01),
    2.4 / Math.max(dy, 0.01),
  );
  const origin = x + (w - dx * scale) / 2;
  route(
    d,
    points.map(([xx, yy]) => [
      origin + (xx - xmin) * scale,
      y + 0.7 + (yy - ymin) * scale,
    ]),
    b.fit ? "STEEL" : "DEMAND",
    !b.fit,
  );
  const dimensions = b.shape.dimensions.map((v) => f(v)).join(" / ");
  d.text(
    x + w / 2,
    y + 5.25,
    `${dimensions}${b.shape.mandrel ? ` ; D${b.shape.mandrel}` : ""}`,
    2.1,
    undefined,
    "center",
  );
}
function schedule(d: Pen, data: RetainingPlotDetailing, m: RetainingModel) {
  d.text(14, 16, "Nomenclature des armatures par repère", 3.6);
  d.text(
    14,
    22,
    `Quantités pour un plot de ${f(data.length)} m · longueur totale du mur ${f(m.geometry.length)} m · acier B500B`,
    2.45,
  );
  const widths = [14, 48, 32, 22, 53, 17, 28, 30, 33],
    edges = [10];
  widths.forEach((w) => edges.push(edges.at(-1)! + w));
  const top = 26,
    head = 10,
    rowHeight = 7.6,
    bottom = top + head + data.bars.length * rowHeight;
  if (bottom > 158)
    throw Error(
      "La nomenclature dépasse la seconde planche : données de ferraillage à contrôler.",
    );
  const headers = [
    "Repère",
    "Zone / Rôle",
    "Nomenclature",
    "Espacement (cm)",
    "Forme cotée¹",
    "Nb / plot",
    "L. unitaire (m)",
    "L. totale (m)",
    "Masse (kg)",
  ];
  for (const x of edges)
    d.line(
      [
        [x, top],
        [x, bottom],
      ],
      "DIMENSIONS",
    );
  d.line(
    [
      [10, top],
      [287, top],
    ],
    "DIMENSIONS",
  );
  headers.forEach((text, j) =>
    boxText(d, text, edges[j] + 1, top + 1, widths[j] - 2, head - 2, 2.5, true),
  );
  for (let i = 0; i <= data.bars.length; i++)
    d.line(
      [
        [10, top + head + i * rowHeight],
        [287, top + head + i * rowHeight],
      ],
      "DIMENSIONS",
    );
  data.bars.forEach((b, i) => {
    const y = top + head + i * rowHeight,
      zone = `${b.zone} · ${b.role}${b.segments > 1 ? ` (${b.count / b.segments} files × ${b.segments} tronçons)` : ""}`;
    const values = [
      b.mark,
      zone,
      `${b.count} HA${b.phi}`,
      `≤ ${b.nominalSpacingCm}`,
      null,
      String(b.count),
      f(b.shape.length),
      f(b.total),
      f(b.mass, 1),
    ];
    values.forEach((text, j) => {
      if (j === 0)
        circledMarks(
          d,
          [b.mark],
          edges[0] + widths[0] / 2,
          y + rowHeight / 2,
          false,
          2.75,
        );
      else if (j === 3)
        d.text(
          edges[j] + widths[j] / 2,
          y + rowHeight / 2,
          `≤ ${b.nominalSpacingCm}`,
          2.5,
          `$\\leq ${b.nominalSpacingCm}$`,
          "center",
        );
      else if (text !== null)
        boxText(
          d,
          text,
          edges[j] + 1,
          y + 1,
          widths[j] - 2,
          rowHeight - 1.4,
          2.4,
          j !== 1,
        );
    });
    shapeCell(d, b, edges[4], y + 0.3, widths[4]);
  });
  d.text(14, 163, "Récapitulatif des masses par diamètre", 2.6);
  data.masses.forEach((v, i) =>
    d.text(
      14 + i * 95,
      168,
      `HA${v.phi} : ${f(v.length)} m × ${f(v.unit, 3)} = ${f(v.mass, 1)} kg`,
      2.3,
    ),
  );
  d.text(214, 163, `Total : ${f(data.totalMass, 1)} kg/plot`, 2.6);
  d.text(214, 168, `${f(data.massPerMetre, 1)} kg/ml de mur`, 2.6);
  d.text(
    14,
    174,
    "¹ A/B/C à l’axe en m ; D en mm. Longueurs affichées au centième ; totaux et masses calculés avant arrondi.",
    2.1,
  );
}
function titleBlock(
  d: Pen,
  m: RetainingModel,
  project: string,
  author: string,
  date: string,
  scales: string,
  folio: number,
  total: number,
) {
  const t = m.plan?.titleBlock ?? {},
    xs = [10, 60, 142, 187, 242, 287];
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
      `MOA : ${t.client || "à renseigner"}`,
      `MOE : ${t.architect || "à renseigner"}`,
      `BE : ${t.organization || author || "à renseigner"}`,
    ],
    [
      t.projectTitle || project,
      `Mur ${m.geometry.type === "t" ? "en T renversé" : "en L"} · plot type`,
      `Plan de ferraillage · non libéré pour exécution`,
    ],
    [
      `Phase ${m.plan?.phase ?? "PRO"} · A4 Paysage`,
      t.date || new Date(date).toLocaleDateString("fr-FR"),
      `Coupe ${scales}`,
    ],
    [
      `Dess. ${t.drawnBy || author || "—"} · visa ${t.drawnVisa || "—"}`,
      `Proj. ${t.designer || "—"} · visa ${t.designVisa || "—"}`,
      `Vérif. ${t.checkedBy || "—"} · visa ${t.checkedVisa || "—"}`,
    ],
    [
      `Plan ${t.number || "MS-PL"} · Ind. ${t.revision || "A"}`,
      `Folio ${folio}/${total}`,
      `Généré ${new Date(date).toLocaleString("fr-FR")}`,
    ],
  ];
  cells.forEach((texts, i) =>
    texts.forEach((v, j) =>
      boxText(
        d,
        v,
        xs[i] + 2,
        180 + j * 6.2,
        xs[i + 1] - xs[i] - 4,
        5.8,
        j === 0 && i === 1 ? 2.6 : 2.1,
      ),
    ),
  );
}
export function retainingPlotPlans(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
): RCPlan[] {
  const data = retainingPlotDetailing(m, r);
  const create = (number: number) => {
    const d = drawing("Mur de soutènement — plot type", `MS-PL-${number}`, "", {
      project,
      author,
      date,
    });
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
    return d;
  };
  const first = create(1);
  first.line(
    [
      [182, 10],
      [182, 178],
    ],
    "FRAME",
  );
  const scale = cut(first, m, data),
    detailScale = node(first, m, data);
  reducedPlan(first, m, data, true);
  reducedPlan(first, m, data, false);
  first.text(118, 166, "Bande d’attentes · plans sans échelle", 1.9);
  boxText(
    first,
    `Formes/ancrages incompatibles : ${
      data.bars
        .filter((b) => !b.fit)
        .map((b) => b.mark)
        .join(", ") || "aucun défaut de place détecté"
    }.`,
    14,
    166,
    100,
    5,
    2,
  );
  first.text(
    14,
    173,
    "Nœud et confinement à justifier. Plan non libéré pour exécution.",
    2.2,
  );
  notes(first, m, data);
  titleBlock(
    first,
    m,
    project,
    author,
    date,
    `1:${scale} · nœud 1:${detailScale}`,
    1,
    2,
  );
  first.plan.scale = `Coupe 1:${scale} ; nœud 1:${detailScale} ; plans sans échelle`;
  const second = create(2);
  schedule(second, data, m);
  titleBlock(
    second,
    m,
    project,
    author,
    date,
    "voir folio 1 · formes sans échelle",
    2,
    2,
  );
  second.plan.scale = "Formes sans échelle";
  return [first.plan, second.plan];
}
