import { drawing, type RCPlan } from "../rc/plans";
import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { doubleArrow, type Pen } from "../rc/distribution-plan";
import {
  retainingPlotDetailing,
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
      points: [entry.at, [rail, entry.at[1]], [x, y]] as P2[],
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
      d.text(
        leader.x,
        leader.y - 1.5,
        leader.text,
        2.1,
        undefined,
        side.right ? "right" : "left",
      );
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
    `${data.bars[1].mark}/${data.bars[4].mark} : attentes adjacentes aux verticales, hors du plan de coupe.`,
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
    d.polygon(
      [
        [x + w / 2 - 6, center - 1.5],
        [x + w / 2 + 6, center - 1.5],
        [x + w / 2 + 6, center + 1.5],
        [x + w / 2 - 6, center + 1.5],
      ],
      "PAPER",
    );
    boxText(
      d,
      group.map((b) => b.mark).join(" / "),
      x + 2,
      center - 1.2,
      w - 4,
      3,
      1.9,
      true,
    );
  }
  const u = data.bars.find((b) => b.role === "Cavaliers en U")!;
  d.text(x - 5, y + 2, u.mark, 1.9, undefined, "right");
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
function notes(
  d: Pen,
  m: RetainingModel,
  data: RetainingPlotDetailing,
  folio: number,
) {
  d.text(185, 14, "Notes techniques · à valider avant exécution", 2.8);
  const texts = [
    "EN 1992-1-1:2004 + AN applicable ; EN 1997-1. Hors séisme.",
    ...data.issues.filter((t) => t.includes("métré partiel")),
    `Béton C${m.materials.fck}/${({ 20: 25, 25: 30, 30: 37, 35: 45 } as const)[m.materials.fck]} ; acier B500B, fyk = 500 MPa.`,
    `Exposition ${m.plan?.exposure ?? "XC2"} ; enrobage voile ${data.coverStem} mm ; semelle ${data.coverBase} mm.`,
    `σsd = fyd = ${f(500 / 1.15, 1)} MPa ; α1…α5 = 1 ; α6 = 1,5 (100 %).`,
    `lbd vert./inf. ${f(data.good.lbd)} m ; sup./horiz. ${f(data.poor.lbd)} m (η1 = 0,7).`,
    `l0 vert. ${f(data.good.lap)} m ; horiz. ${f(data.poor.lap)} m ; adhérence à confirmer.`,
    `Mandrin ≥ 4Ø si Ø ≤ 16 mm ; sinon 7Ø. Épingles 135°, queue ≥ max(5Ø, 50 mm).`,
    `Plot ${f(data.length)} m ; stock ${f(data.stock)} m. Façonnage à l’axe ; cotes en m.`,
    `Épingles ${data.pins.mark} : ${f(data.pins.count / (data.length * m.geometry.height), 2)} /m² ; ligatures aux croisements.`,
    "Reprise au-dessus de semelle : surface à préparer ; cisaillement d’interface à vérifier.",
    "Assise et drainage à valider sur site ; barbacanes, joints et bêche non définis.",
  ];
  texts.push(
    `Mandrin retenu : D = ${(m.detailing.phi <= 16 ? 4 : 7) * m.detailing.phi} ≥ ${(m.detailing.phi <= 16 ? 4 : 7) * m.detailing.phi} mm (minimum géométrique).`,
  );
  if (folio === 0) texts.push(...data.hypotheses.slice(0, 3));
  else texts.push(...data.hypotheses.slice(3), ...data.issues.slice(0, 2));
  let y = 18;
  for (const t of texts) {
    const rows = lines(t, 99, 2.05);
    rows.forEach((v) => {
      d.text(185, y, v, 2.05);
      y += 2.65;
    });
  }
}
function shapeCell(d: Pen, b: PlotBar, x: number, y: number, w: number) {
  const points = b.shape.points,
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const minx = Math.min(...xs),
    miny = Math.min(...ys),
    dx = Math.max(...xs) - minx,
    dy = Math.max(...ys) - miny;
  const sc = Math.min((w - 4) / Math.max(dx, 0.01), 4 / Math.max(dy, 0.01));
  route(
    d,
    points.map(([a, z]) => [x + 2 + (a - minx) * sc, y + 1 + (z - miny) * sc]),
    b.fit ? "STEEL" : "DEMAND",
    !b.fit,
  );
  const dims = b.shape.dimensions.map((v) => f(v, 2)).join(" / ");
  boxText(
    d,
    `${dims}${b.shape.mandrel ? ` ; D${b.shape.mandrel}` : ""}`,
    x + 0.8,
    y + 6,
    w - 1.6,
    5.4,
    1.85,
    true,
  );
}
function schedule(
  d: Pen,
  data: RetainingPlotDetailing,
  rows: PlotBar[],
  index: number,
  total: number,
) {
  const widths = [9, 20, 12, 11, 14, 8, 10, 10, 11],
    edges = [182];
  widths.forEach((w) => edges.push(edges.at(-1)! + w));
  d.text(
    185,
    77.5,
    `Nomenclature · ${index + 1}/${total} · quantités par plot`,
    2.45,
  );
  const top = 80,
    head = 12,
    rowHeight = 12.5,
    bottom = top + head + 5 * rowHeight;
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
      [182, top],
      [287, top],
    ],
    "DIMENSIONS",
  );
  const headers = [
    "Repère",
    "Zone / Rôle",
    "Nuance & Ø",
    "Espace- ment",
    "Forme cotée¹",
    "Nb / plot",
    "L. unit. (m)",
    "L. tot. (m)",
    "Masse (kg)",
  ];
  headers.forEach((s, i) =>
    boxText(d, s, edges[i] + 0.6, top + 1, widths[i] - 1.2, head - 1, 2, true),
  );
  for (let i = 0; i <= 5; i++)
    d.line(
      [
        [182, top + head + i * rowHeight],
        [287, top + head + i * rowHeight],
      ],
      "DIMENSIONS",
    );
  rows.forEach((b, i) => {
    const y = top + head + i * rowHeight;
    const vals = [
      b.mark,
      `${b.zone} / ${b.role}`,
      `B500B Ø${b.phi}`,
      `≈ ${f(b.pitch * 100, 1)} cm`,
      null,
      String(b.count),
      f(b.shape.length, 3),
      f(b.total, 2),
      f(b.mass, 1),
    ];
    vals.forEach((v, j) => {
      if (j === 3) {
        d.text(
          edges[j] + widths[j] / 2,
          y + 4,
          `≈ ${f(b.pitch * 100, 1)} cm`,
          1.9,
          `$\\approx ${f(b.pitch * 100, 1).replace(",", "{,}")}\\,\\mathrm{cm}$`,
          "center",
        );
      } else if (v !== null)
        boxText(
          d,
          v,
          edges[j] + 0.6,
          y + 1,
          widths[j] - 1.2,
          rowHeight - 1.6,
          2.05,
          j !== 1,
        );
    });
    shapeCell(d, b, edges[4], y + 0.5, widths[4]);
  });
  let y = bottom + 3;
  d.text(185, y, "Récapitulatif global · tous repères et recouvrements", 2.05);
  y += 3;
  for (const mass of data.masses) {
    d.text(
      185,
      y,
      `HA${mass.phi} : ${f(mass.length)} m × ${f(mass.unit, 3)} = ${f(mass.mass, 1)} kg`,
      2.05,
    );
    y += 2.8;
  }
  d.text(
    185,
    y + 1,
    `Total : ${f(data.totalMass, 1)} kg/plot · ${f(data.massPerMetre, 1)} kg/ml`,
    2.45,
  );
  d.text(
    185,
    175,
    "¹ A / B / C à l’axe (m) ; D : mandrin (mm). Hors chutes et fil.",
    1.95,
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
      `Plan de ferraillage · étude à valider`,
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
function barDetails(d: Pen, data: RetainingPlotDetailing, rows: PlotBar[]) {
  d.text(14, 16, "Détails de façonnage · formes sans échelle", 3);
  rows.forEach((b, i) => {
    const y = 25 + i * 28;
    d.text(15, y, `${b.mark} · ${b.zone} · ${b.role}`, 2.8);
    const pts = b.shape.points,
      xs = pts.map((p) => p[0]),
      zs = pts.map((p) => p[1]);
    const xmin = Math.min(...xs),
      zmin = Math.min(...zs),
      dx = Math.max(...xs) - xmin,
      dz = Math.max(...zs) - zmin;
    const sc = Math.min(55 / Math.max(dx, 0.01), 12 / Math.max(dz, 0.01));
    route(
      d,
      pts.map(([x, z]) => [119 + (x - xmin) * sc, y + 5 + (z - zmin) * sc]),
      b.fit ? "STEEL" : "DEMAND",
      !b.fit,
    );
    b.shape.vertices.slice(1).forEach((point, j) => {
      const before = b.shape.vertices[j],
        vx = point[0] - before[0],
        vz = point[1] - before[1],
        len = Math.hypot(vx, vz) || 1;
      d.text(
        119 + ((point[0] + before[0]) / 2 - xmin) * sc - (2 * vz) / len,
        y + 5 + ((point[1] + before[1]) / 2 - zmin) * sc + (2 * vx) / len,
        String.fromCharCode(65 + j),
        2,
        undefined,
        "center",
      );
    });
    const dimensions = b.shape.dimensions
      .map((v, j) => `${String.fromCharCode(65 + j)} = ${f(v, 3)} m`)
      .join(" ; ");
    boxText(
      d,
      dimensions +
        (b.shape.mandrel ? ` ; mandrin D = ${b.shape.mandrel} mm` : ""),
      15,
      y + 4,
      100,
      6,
      2.2,
    );
    boxText(
      d,
      `${b.count} barres ; longueur unitaire ${f(b.shape.length, 3)} m ; ${b.segments} tronçon(s)/file.`,
      15,
      y + 11,
      100,
      5.5,
      2.1,
    );
    boxText(
      d,
      `${b.fit ? "Place disponible : compatible." : "FORME INCOMPATIBLE : détail à revoir."} ${b.comment ?? "Ancrages et jonctions aux extrémités à justifier."}`,
      15,
      y + 17,
      160,
      8,
      2.1,
    );
    if (i < rows.length - 1)
      route(
        d,
        [
          [14, y + 25],
          [178, y + 25],
        ],
        "DIMENSIONS",
      );
  });
  d.text(
    14,
    173,
    "Nœud en ouverture et confinement : à justifier. Plan non libéré pour exécution.",
    2.2,
  );
}
export function retainingPlotPlans(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
): RCPlan[] {
  const data = retainingPlotDetailing(m, r),
    total = Math.ceil(data.bars.length / 5);
  return Array.from({ length: total }, (_, index) => {
    const d = drawing(
      "Mur de soutènement — plot type",
      `MS-PL-${index + 1}`,
      "",
      { project, author, date },
    );
    d.plan.items.length = 0; // This sheet owns its exact 10 mm frame and title block.
    (d.plan as RCPlan).footer = "embedded";
    d.rect(10, 10, 277, 190, "FRAME");
    d.line(
      [
        [10, 178],
        [287, 178],
      ],
      "FRAME",
    );
    d.line(
      [
        [182, 10],
        [182, 178],
      ],
      "FRAME",
    );
    d.line(
      [
        [182, 74],
        [287, 74],
      ],
      "FRAME",
    );
    const rows = data.bars.slice(index * 5, index * 5 + 5);
    let scale: number, detailScale: number;
    if (index === 0) {
      scale = cut(d, m, data);
      detailScale = node(d, m, data);
      reducedPlan(d, m, data, true);
      reducedPlan(d, m, data, false);
      d.text(
        118,
        166,
        `${data.bars[1].mark}/${data.bars[4].mark} : bande d’attentes · plans sans échelle`,
        1.9,
      );
    } else {
      const temp = drawing("", "", "", { project, author, date });
      temp.plan.items.length = 0;
      scale = cut(temp, m, data);
      detailScale = node(temp, m, data);
      barDetails(d, data, rows);
    }
    if (index === 0) {
      boxText(
        d,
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
      d.text(
        14,
        173,
        "Nœud en ouverture et confinement : à justifier. Plan non libéré pour exécution.",
        2.2,
      );
    }
    notes(d, m, data, index);
    schedule(d, data, data.bars.slice(index * 5, index * 5 + 5), index, total);
    titleBlock(
      d,
      m,
      project,
      author,
      date,
      `1:${scale} · nœud 1:${detailScale}${index ? " (f.1)" : ""}`,
      index + 1,
      total,
    );
    d.plan.scale = `Coupe 1:${scale} ; nœud 1:${detailScale} ; plans sans échelle`;
    return d.plan;
  });
}
