import { isBentAnchorage, beamEndShapeName } from "./bending";
import { beamSpanGeometry } from "./beam-geometry";
import { columnTiePaths } from "./column-ties";
import { standardRCPlans } from "./standard-rc-plan";
import type { RCModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { columnStirrups } from "./visual-data";
import { steelBars } from "./presentation";
import { beamBarPath, beamBarSegments, linkPaths } from "./bending";
import {
  PLAN_COLORS,
  steelSegments,
  stirrupRows,
  type StirrupRow,
} from "./plan-data";
import { typography, escapeTextTex } from "../report-typography";
export type PlanPrimitive =
  | { kind: "polygon"; points: [number, number][]; layer: string }
  | { kind: "line"; points: [number, number][]; layer: string; dash?: boolean }
  | {
      kind: "circle";
      x: number;
      y: number;
      r: number;
      layer: string;
      filled?: boolean;
    }
  | {
      kind: "text";
      x: number;
      y: number;
      text: string;
      latex?: string;
      size: number;
      bold?: boolean;
      anchor?: "left" | "center" | "right";
      layer: string;
    };
export type RCPlan = {
  title: string;
  number: string;
  scale: string;
  items: PlanPrimitive[];
  width: 297 | 210;
  height: 210 | 297;
  /** The drawing already includes its own dated folio inside the frame. */
  footer?: "embedded";
};
export type PlanMetadata = {
  project: string;
  author: string;
  date: string;
  revision?: string;
  organization?: string;
  projectReference?: string;
  checkedBy?: string;
  sheetOverrides?: Record<string, { number: string; title: string }>;
};
const n = (x: number, d = 2) => Number(x.toFixed(d)).toString();
const weights: Record<string, number> = {
  CONCRETE: 0.2,
  STEEL: 0.28,
  TENSION: 0.28,
  COMPRESSION: 0.28,
  STIRRUPS: 0.16,
  DIMENSIONS: 0.13,
  TEXT: 0.13,
  FRAME: 0.25,
  DEMAND: 0.2,
  CAPACITY: 0.25,
};
export function drawing(
  title: string,
  number: string,
  scale: string,
  meta: PlanMetadata,
  orientation: "landscape" | "portrait" = "landscape",
) {
  const portrait = orientation === "portrait";
  const width = portrait ? 210 : 297;
  const height = portrait ? 297 : 210;
  const items: PlanPrimitive[] = [];
  const line = (points: [number, number][], layer = "CONCRETE", dash = false) =>
    items.push({ kind: "line", points, layer, dash });
  const polygon = (points: [number, number][], layer: string) =>
    items.push({ kind: "polygon", points, layer });
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    layer = "CONCRETE",
  ) =>
    line(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
        [x, y],
      ],
      layer,
    );
  const text = (
    x: number,
    y: number,
    text: string,
    size = 2.5,
    latex?: string,
    anchor: "left" | "center" | "right" = "left",
    layer = "TEXT",
  ) =>
    items.push({
      kind: "text",
      x,
      y,
      text,
      size,
      bold: size >= 3,
      latex,
      anchor,
      layer,
    });
  const dim = (
    x1: number,
    x2: number,
    y: number,
    label: string,
    latex?: string,
  ) => {
    line(
      [
        [x1, y - 2],
        [x1, y + 2],
      ],
      "DIMENSIONS",
    );
    line(
      [
        [x2, y - 2],
        [x2, y + 2],
      ],
      "DIMENSIONS",
    );
    line(
      [
        [x1, y],
        [x2, y],
      ],
      "DIMENSIONS",
    );
    text((x1 + x2) / 2, y - 3, label, 2.2, latex, "center");
  };
  const circle = (x: number, y: number, r: number, layer = "STEEL") =>
    items.push({ kind: "circle", x, y, r, layer });
  rect(5, 5, width - 10, height - 10, "FRAME");
  text(12, 14, title, 4);
  text(
    12,
    20,
    portrait
      ? "Cotes en m · espacements en cm · diamètres et enrobage en mm"
      : "Longueurs : m · sections et espacements : cm · diamètres et enrobage : mm",
    2.2,
  );
  if (portrait) {
    rect(5, 260, 200, 32, "FRAME");
    line(
      [
        [111, 260],
        [111, 292],
      ],
      "FRAME",
    );
    line(
      [
        [157, 260],
        [157, 292],
      ],
      "FRAME",
    );
    line(
      [
        [111, 275],
        [205, 275],
      ],
      "FRAME",
    );
    text(
      9,
      267,
      (meta.organization?.trim() || "CaliSigma Structural").slice(0, 44),
      3.1,
    );
    text(9, 274, meta.project.slice(0, 53), 2.7);
    text(
      9,
      282,
      `Auteur : ${meta.author.trim() || "Non renseigné"}`.slice(0, 55),
      2.1,
    );
    text(9, 287, "Étude de ferraillage · dispositions à confirmer", 2.1);
    text(115, 265, "FORMAT / ÉCHELLE", 2);
    text(115, 271, `A4 portrait · ${scale}`, 2.4);
    text(161, 265, "PLAN / INDICE", 2);
    text(161, 271, `${number} / ${meta.revision || "A"}`, 2.4);
    text(115, 281, "ÉTABLI LE", 2);
    text(115, 287, meta.date, 2.2);
    text(161, 281, "VÉRIFIÉ PAR", 2);
    text(161, 287, (meta.checkedBy?.trim() || "—").slice(0, 24), 2.2);
  } else {
    line(
      [
        [5, 174],
        [292, 174],
      ],
      "FRAME",
    );
    text(
      12,
      180,
      "Dispositions à confirmer avant exécution : ancrages, recouvrements, interfaces et contrôles non couverts.",
      2.1,
    );
    rect(5, 184, 287, 21, "FRAME");
    line(
      [
        [174, 184],
        [174, 205],
      ],
      "FRAME",
    );
    line(
      [
        [232, 184],
        [232, 205],
      ],
      "FRAME",
    );
    line(
      [
        [174, 195],
        [292, 195],
      ],
      "FRAME",
    );
    text(
      9,
      190,
      (meta.organization?.trim() || "CaliSigma Structural").slice(0, 64),
      3.1,
    );
    text(9, 196, meta.project.slice(0, 76), 2.8);
    text(
      9,
      201.5,
      `Auteur : ${meta.author.trim() || "Non renseigné"}`.slice(0, 90),
      2.1,
    );
    text(178, 189, "FORMAT / ÉCHELLES", 1.9);
    text(178, 193, `A4 paysage · ${scale}`, 2.3);
    text(236, 189, "PLAN / INDICE", 1.9);
    text(236, 193, `${number} / ${meta.revision || "A"}`, 2.3);
    text(178, 199, "ÉTABLI LE", 1.9);
    text(178, 203, meta.date, 2.1);
    text(
      236,
      199,
      `Vérifié : ${meta.checkedBy?.trim() || "—"}`.slice(0, 32),
      1.8,
    );
    text(
      236,
      203,
      (meta.projectReference?.trim() || "297 × 210 mm").slice(0, 32),
      2.1,
    );
  }
  return {
    plan: {
      title,
      number,
      scale,
      items,
      width,
      height,
    } satisfies RCPlan,
    line,
    rect,
    text,
    dim,
    circle,
    polygon,
  };
}
export function scaleFor(mm: number, max: number) {
  return (
    [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => mm / s <= max) ??
    Math.ceil(mm / max / 100) * 100
  );
}
export function section(
  d: ReturnType<typeof drawing>,
  m: RCModel,
  r: RCResult,
  design: any,
  cx: number,
  cy: number,
) {
  const col = m.kind === "rc-column",
    circ = col && m.section.type === "circ",
    t = !col && m.section.type === "t";
  const b =
      (col ? (circ ? m.section.a_cm : m.section.b_cm) : m.section.bw_cm) * 10,
    h = (col ? (circ ? m.section.a_cm : m.section.h_cm) : m.section.h_cm) * 10,
    bf = t ? m.section.beff_cm * 10 : b,
    hf = t ? m.section.hf_cm * 10 : 0;
  const s = scaleFor(Math.max(bf, h), 52),
    x = cx - bf / s / 2,
    y = cy - h / s / 2,
    web = cx - b / s / 2,
    c = m.detailing.cnom_mm,
    pt = m.detailing.phi_t_mm;
  if (circ) d.circle(cx, cy, b / s / 2, "CONCRETE");
  else if (t)
    d.line(
      [
        [x, y],
        [x + bf / s, y],
        [x + bf / s, y + hf / s],
        [web + b / s, y + hf / s],
        [web + b / s, y + h / s],
        [web, y + h / s],
        [web, y + hf / s],
        [x, y + hf / s],
        [x, y],
      ],
      "CONCRETE",
    );
  else d.rect(web, y, b / s, h / s);
  if (circ) d.circle(cx, cy, (b / 2 - c - pt / 2) / s, "STIRRUPS");
  else if (col) {
    const links = columnTiePaths(b, h, c, pt, r.reinforcement.layout);
    for (const path of [...links.outer, ...links.supplementary])
      d.line(
        path.map(([xx, yy]) => [web + xx / s, y + yy / s]),
        "STIRRUPS",
      );
  } else if (!col && r.stirrup_detail) {
    const link = r.stirrup_detail;
    for (const path of linkPaths(
      b,
      h,
      c,
      pt,
      link.mandrel_mm,
      link.tail_mm,
      link.angle_deg,
    ))
      d.line(
        path.map(([xx, yy]) => [web + xx / s, y + yy / s]),
        "STIRRUPS",
      );
  } else
    d.rect(
      web + (c + pt / 2) / s,
      y + (c + pt / 2) / s,
      (b - 2 * c - pt) / s,
      (h - 2 * c - pt) / s,
      "STIRRUPS",
    );
  if (col) {
    const lay = r.reinforcement.layout,
      e = lay.e_mm;
    if (circ)
      for (let j = 0; j < lay.n; j++)
        d.circle(
          cx + ((b / 2 - e) / s) * Math.cos((j * 2 * Math.PI) / lay.n),
          cy + ((h / 2 - e) / s) * Math.sin((j * 2 * Math.PI) / lay.n),
          Math.max(0.35, lay.phi / 2 / s),
        );
    else {
      for (let j = 0; j < lay.k; j++)
        for (const yy of [e, h - e])
          d.circle(
            web + (e + ((b - 2 * e) * j) / (lay.k - 1)) / s,
            y + yy / s,
            Math.max(
              0.35,
              (j === 0 || j === lay.k - 1 ? lay.phi : lay.phi_i) / 2 / s,
            ),
          );
      for (let j = 1; j <= lay.m; j++)
        for (const xx of [e, b - e])
          d.circle(
            web + xx / s,
            y + (e + ((h - 2 * e) * j) / (lay.m + 1)) / s,
            Math.max(0.35, lay.phi_i / 2 / s),
          );
    }
  } else {
    for (const [steel, bottom] of [
      [design.tension, !design.negative],
      [design.compression, design.negative],
    ] as const)
      for (const bar of steelBars(steel))
        d.circle(
          web + bar.x_mm / s,
          y + (bottom ? h - bar.offset_mm : bar.offset_mm) / s,
          Math.max(0.3, bar.phi_mm / 2 / s),
          steel === design.tension ? "TENSION" : "COMPRESSION",
        );
  }
  d.dim(x, x + bf / s, y + h / s + 7, `${circ ? "D" : "b"} = ${n(bf / 10)} cm`);
  d.text(
    x + bf / s + 3,
    cy,
    `h = ${n(h / 10)} cm`,
    2.2,
    `$h=${n(h / 10)}\\,\\mathrm{cm}$`,
  );
  d.text(cx, y - 7, `COUPE · 1:${s}`, 2.4, undefined, "center");
  d.text(
    cx,
    y + h / s + 15,
    `Cadre HA${pt} · cnom ${c} mm`,
    2.2,
    `$\\phi_t=${pt}\\,\\mathrm{mm},\\quad c_{nom}=${c}\\,\\mathrm{mm}$`,
    "center",
  );
  return s;
}
type Drawing = ReturnType<typeof drawing>;
function legend(d: Drawing, column: boolean) {
  const y = 168;
  for (const [x, layer, label] of (column
    ? [
        [12, "STEEL", "Longitudinaux"],
        [72, "STIRRUPS", "Cadres / épingles"],
      ]
    : [
        [202, "TENSION", "Traction"],
        [235, "COMPRESSION", "Compression / montage"],
      ]) as [number, string, string][]) {
    d.line(
      [
        [x, y],
        [x + 6, y],
      ],
      layer,
    );
    d.text(x + 8, y, label, 2.1);
  }
  if (!column) d.text(202, 160, "Couleurs selon les besoins ELU.", 2);
}
function transverseTable(
  d: Drawing,
  rows: StirrupRow[],
  x: number,
  y: number,
  width: number,
  limit: number,
) {
  d.text(
    x,
    y,
    `ACIERS TRANSVERSAUX${rows.length > limit ? " · suite en annexe" : ""}`,
    2.8,
  );
  const cols = [0, 0.2, 0.32, 0.46, 0.65, 0.83].map((v) => x + v * width);
  ["Repère", "HA", "Cadres*", "Pas (cm)", "Début (m)", "Fin (m)"].forEach(
    (v, i) => d.text(cols[i], y + 6, v, 2.1),
  );
  d.line(
    [
      [x, y + 9],
      [x + width, y + 9],
    ],
    "DIMENSIONS",
  );
  rows
    .slice(0, limit)
    .forEach((r, j) =>
      [
        r.id,
        String(r.phi),
        String(r.count),
        n(r.spacing / 10, 1),
        n(r.start / 1000, 3),
        n(r.end / 1000, 3),
      ].forEach((v, i) => d.text(cols[i], y + 14 + j * 5, v, 2.1)),
    );
  return rows.length > limit;
}
function transverseAnnotations(
  d: Drawing,
  rows: StirrupRow[],
  map: (x: number) => number,
  y: number,
) {
  // Ordered leaders remain legible in short zones; every zone is tabulated.
  const shown =
    rows.length <= 6 ? rows : [...rows.slice(0, 3), ...rows.slice(-3)];
  shown.forEach((row, i) => {
    const x = map((row.start + row.end) / 2000),
      tx = 14 + ((i + 0.5) * 266) / shown.length;
    d.line(
      [
        [x, y],
        [x, y + 3],
        [tx, y + 8],
      ],
      "DIMENSIONS",
    );
    d.text(
      tx,
      y + 11,
      `${row.id} : ${row.count} cadres / ${n(row.spacing / 10, 1)} cm`,
      2,
      undefined,
      "center",
    );
  });
}
function scheduleContinuation(
  plans: RCPlan[],
  long: { id: string; bars: string; a: string; b: string; length: string }[],
  transverse: StirrupRow[],
  meta: PlanMetadata,
  number: string,
) {
  for (let i = 0; i < long.length; i += 22) {
    const d = drawing(
      "Aciers longitudinaux — suite",
      `${number}-L${1 + Math.floor(i / 22)}`,
      "longueurs en m",
      meta,
    );
    const cols = [12, 65, 110, 155, 200];
    ["Repère", "Barres", "Début (m)", "Fin (m)", "Longueur (m)"].forEach(
      (v, j) => d.text(cols[j], 38, v, 2.4),
    );
    long
      .slice(i, i + 22)
      .forEach((r, j) =>
        [r.id, r.bars, r.a, r.b, r.length].forEach((v, k) =>
          d.text(cols[k], 46 + j * 5, v, 2.3),
        ),
      );
    plans.push(d.plan);
  }
  for (let i = 0; i < transverse.length; i += 22) {
    const d = drawing(
      "Aciers transversaux — suite",
      `${number}-T${1 + Math.floor(i / 22)}`,
      "espacements en cm · abscisses en m",
      meta,
    );
    transverseTable(d, transverse.slice(i, i + 22), 12, 35, 270, 22);
    d.text(
      12,
      164,
      "* Un cadre à une limite commune est compté une seule fois.",
      2.3,
    );
    plans.push(d.plan);
  }
}
export function legacyRcPlans(
  m: RCModel,
  r: RCResult,
  meta: PlanMetadata,
): RCPlan[] {
  const title = m.documentation?.titleBlock;
  meta = {
    ...meta,
    project: title?.projectTitle?.trim() || meta.project,
    author: title?.drawnBy?.trim() || meta.author,
    revision: title?.revision?.trim() || meta.revision,
    date: title?.date?.trim() || meta.date,
    organization: title?.organization,
    projectReference: title?.projectReference,
    checkedBy: title?.checkedBy,
  };
  const plans: RCPlan[] = [];
  const finish = () =>
    plans.map((plan) => {
      if (r.torsion?.active)
        plan = {
          ...plan,
          items: [
            ...plan.items,
            {
              kind: "text",
              x: 12,
              y: 27,
              text: "TORSION : compléments longitudinaux et cadres V+T à détailler avant exécution.",
              size: 2.4,
              bold: true,
              layer: "TEXT",
            },
          ],
        };
      const override = title?.sheets?.[plan.number];
      if (!override) return plan;
      const number = override.number.trim() || plan.number;
      const label = override.title.trim() || plan.title;
      return {
        ...plan,
        number,
        title: label,
        items: plan.items.map((item) =>
          item.kind !== "text"
            ? item
            : {
                ...item,
                text:
                  item.text === plan.title
                    ? label
                    : item.text === `${plan.number} / ${meta.revision || "A"}`
                      ? `${number} / ${meta.revision || "A"}`
                      : item.text,
              },
        ),
      };
    });
  if (m.kind === "rc-column") {
    const H = m.geometry.l_m * 1000,
      s = scaleFor(H, 120),
      b = (m.section.type === "circ" ? m.section.a_cm : m.section.b_cm) * 10,
      d = drawing(
        "Poteau — plan de ferraillage",
        "BA-P01",
        `élévation 1:${s}`,
        meta,
      ),
      x = 38,
      y = 32,
      w = b / s,
      eh = H / s,
      e = r.reinforcement.layout.e_mm;
    d.rect(x, y, w, eh);
    for (const xx of [x + e / s, x + w - e / s])
      d.line(
        [
          [xx, y],
          [xx, y + eh],
        ],
        "STEEL",
      );
    const positions = columnStirrups(m, r),
      trans = stirrupRows(positions, m.detailing.phi_t_mm);
    for (const z of positions)
      d.line(
        [
          [x + m.detailing.cnom_mm / s, y + eh - (z * 1000) / s],
          [x + w - m.detailing.cnom_mm / s, y + eh - (z * 1000) / s],
        ],
        "STIRRUPS",
      );
    d.line(
      [
        [x - 8, y],
        [x - 8, y + eh],
      ],
      "DIMENSIONS",
    );
    d.text(
      x - 11,
      y + eh / 2,
      `L = ${n(H / 1000, 3)} m`,
      2.5,
      `$L=${n(H / 1000, 3)}\\,\\mathrm{m}$`,
      "right",
    );
    const lap = r.reinforcement.lap;
    if (lap) {
      const l = Math.min(H, lap.l0_cm * 10) / s;
      d.line(
        [
          [x - 4, y + eh - l],
          [x - 6, y + eh - l],
          [x - 6, y + eh],
        ],
        "DIMENSIONS",
      );
      d.text(
        12,
        y + eh - l - 3,
        `l0 = ${n(lap.l0_cm / 100, 3)} m`,
        2.2,
        `$l_0=${n(lap.l0_cm / 100, 3)}\\,\\mathrm{m}$`,
      );
    }
    const lay = r.reinforcement.layout,
      cs = section(d, m, r, null, 191, 58);
    d.plan.scale += ` · coupe 1:${cs}`;
    const rods = [
      { id: "L1", count: lay.mixed ? 4 : lay.n, phi: lay.phi },
      ...(lay.mixed && lay.n > 4
        ? [{ id: "L2", count: lay.n - 4, phi: lay.phi_i }]
        : []),
    ];
    rods.forEach((v, j) => {
      const yy = y + 10 + j * 8;
      d.line(
        [
          [x + e / s, yy],
          [x - 5, yy - 5],
          [12, yy - 5],
        ],
        "STEEL",
      );
      d.text(
        12,
        yy - 8,
        `${v.id} : ${v.count} HA${v.phi}`,
        2.3,
        undefined,
        "left",
        "STEEL",
      );
    });
    const shown =
      trans.length <= 6 ? trans : [...trans.slice(0, 3), ...trans.slice(-3)];
    [...shown].reverse().forEach((v, j) => {
      const yy = y + eh - (v.start + v.end) / 2 / s,
        ty =
          y + 10 + j * Math.min(17, (eh - 15) / Math.max(1, shown.length - 1));
      d.line(
        [
          [x + w, yy],
          [x + w + 4, yy],
          [77, ty],
        ],
        "DIMENSIONS",
      );
      d.text(78, ty, `${v.id} : ${v.count} / ${n(v.spacing / 10, 1)} cm`, 2.1);
    });
    d.text(126, 100, "ACIERS LONGITUDINAUX", 2.8);
    [
      [126, "Repère"],
      [154, "Barres"],
      [197, "H libre (m)"],
    ].forEach(([xx, v]) => d.text(Number(xx), 106, String(v), 2.2));
    d.line(
      [
        [126, 109],
        [282, 109],
      ],
      "DIMENSIONS",
    );
    rods.forEach((v, j) => {
      d.text(126, 115 + j * 5, v.id, 2.3);
      d.text(154, 115 + j * 5, `${v.count} HA${v.phi}`, 2.3);
      d.text(197, 115 + j * 5, n(H / 1000, 3), 2.3);
    });
    transverseTable(d, trans, 126, 128, 156, 5);
    legend(d, true);
    d.text(126, 170, "* Cadres comptés une fois aux limites de zones.", 2);
    for (const p of d.plan.items)
      if (p.kind === "text" && p.text.startsWith("A4 paysage"))
        p.text = `A4 paysage · ${d.plan.scale}`;
    plans.push(d.plan);
    if (trans.length > 5) {
      scheduleContinuation(plans, [], trans.slice(5), meta, "BA-P01-N");
    }
    return finish();
  }
  m.spans.forEach((span, i) => {
    const L = r.effective_lengths_m[i],
      physical = beamSpanGeometry(m, i, L),
      groups = r.bars[i],
      all = [...groups.top.groups, ...groups.bottom.groups],
      minX = Math.min(
        physical.leftEdge,
        ...all.flatMap((g: any) =>
          beamBarPath(
            g,
            groups.bottom.groups.includes(g),
            m.section.h_cm * 10,
            m.detailing.cnom_mm + m.detailing.phi_t_mm + g.phi_mm / 2,
          ).map((p) => p[0]),
        ),
      ),
      maxX = Math.max(
        physical.rightEdge,
        ...all.flatMap((g: any) =>
          beamBarPath(
            g,
            groups.bottom.groups.includes(g),
            m.section.h_cm * 10,
            m.detailing.cnom_mm + m.detailing.phi_t_mm + g.phi_mm / 2,
          ).map((p) => p[0]),
        ),
      ),
      s = Math.max(
        scaleFor((maxX - minX) * 1000, 240),
        scaleFor(m.section.h_cm * 10, 24),
      ),
      x = 14 - (minX * 1000) / s,
      y = 42,
      h = (m.section.h_cm * 10) / s,
      w = (L * 1000) / s;
    const d = drawing(
        `${span.name} — plan de ferraillage`,
        `BA-B${String(i + 1).padStart(2, "0")}`,
        `profil 1:${s}`,
        meta,
      ),
      rows: {
        id: string;
        bars: string;
        a: string;
        b: string;
        length: string;
      }[] = [];
    d.rect(
      x + (physical.leftEdge * 1000) / s,
      y,
      ((physical.rightEdge - physical.leftEdge) * 1000) / s,
      h,
    );
    for (const [j, xx] of [
      [i, x + (physical.leftAxis * 1000) / s],
      [i + 1, x + (physical.rightAxis * 1000) / s],
    ]) {
      const sw = (m.supports[j].width_m * 1000) / s;
      d.rect(xx - sw / 2, y - 3, sw, h + 6);
    }
    for (const z of r.shear[i].positions_m)
      d.line(
        [
          [x + (z * 1000) / s, y + m.detailing.cnom_mm / s],
          [x + (z * 1000) / s, y + h - m.detailing.cnom_mm / s],
        ],
        "STIRRUPS",
      );
    for (const [nappe, bottom] of [
      ["bottom", true],
      ["top", false],
    ] as const)
      groups[nappe].groups.forEach((g: any, j: number) => {
        const offset =
            g.bars?.[0]?.offset_mm ??
            m.detailing.cnom_mm + m.detailing.phi_t_mm + g.phi_mm / 2,
          yy = y + (bottom ? m.section.h_cm * 10 - offset : offset) / s,
          id = `${bottom ? "B" : "H"}${j + 1}`;
        for (const seg of beamBarSegments(
          r,
          i,
          nappe,
          g,
          m.section.h_cm * 10,
          offset,
        ))
          d.line(
            seg.points.map(([xx, yy]) => [x + (xx * 1000) / s, y + yy / s]),
            seg.layer,
          );
        rows.push({
          id,
          bars: `${g.count} HA${g.phi_mm}`,
          a: n(g.start_m, 3),
          b: n(g.end_m, 3),
          length: n(g.length_m, 3),
        });
        const tx =
            x + ((Math.max(0, g.start_m) + Math.min(L, g.end_m)) * 500) / s,
          labelX = 14 + ((j + 0.5) * 266) / groups[nappe].groups.length,
          ty = bottom ? y + h + 8 : 31;
        d.line(
          [
            [tx, yy],
            [labelX, ty + (bottom ? -3 : 3)],
          ],
          "DIMENSIONS",
        );
        d.text(
          labelX,
          ty,
          `${id} : ${g.count} HA${g.phi_mm}`,
          2.3,
          undefined,
          "center",
        );
      });
    const trans = stirrupRows(r.shear[i].positions_m, m.detailing.phi_t_mm);
    transverseAnnotations(d, trans, (t) => x + (t * 1000) / s, y + h + 4);
    d.dim(
      x,
      x + w,
      y + h + 27,
      `leff = ${n(L, 3)} m · ln = ${n(span.ln_m, 3)} m`,
      `$l_{eff}=${n(L, 3)}\\,\\mathrm{m}\\quad l_n=${n(span.ln_m, 3)}\\,\\mathrm{m}$`,
    );
    const cs = section(d, m, r, r.spans[i], 249, 117);
    d.plan.scale += ` · coupe 1:${cs}`;
    d.text(
      12,
      97,
      `ACIERS LONGITUDINAUX${rows.length > 4 ? " · suite en annexe" : ""}`,
      2.8,
    );
    const cols = [12, 52, 91, 126, 161];
    ["Repère", "Barres", "Début (m)", "Fin (m)", "Longueur (m)"].forEach(
      (v, j) => d.text(cols[j], 104, v, 2.2),
    );
    d.line(
      [
        [12, 107],
        [190, 107],
      ],
      "DIMENSIONS",
    );
    rows
      .slice(0, 4)
      .forEach((v, j) =>
        [v.id, v.bars, v.a, v.b, v.length].forEach((t, k) =>
          d.text(cols[k], 113 + j * 5, t, 2.2),
        ),
      );
    transverseTable(d, trans, 12, 135, 178, 3);
    d.text(
      202,
      148,
      `Cadres HA${m.detailing.phi_t_mm} · ${m.detailing.branches} branches`,
      2.1,
    );
    if (r.stirrup_detail) {
      const link = r.stirrup_detail;
      d.text(
        202,
        153,
        `Crochets ${link.angle_deg}° · retours ${n(link.tail_mm / 10, 1)} cm`,
        2.1,
      );
      d.text(202, 158, `Mandrin des cadres : ${n(link.mandrel_mm)} mm`, 2.1);
    }
    legend(d, false);
    d.text(
      12,
      171,
      "* Un cadre à une limite commune est compté une seule fois.",
      1.9,
    );
    for (const p of d.plan.items)
      if (p.kind === "text" && p.text.startsWith("A4 paysage"))
        p.text = `A4 paysage · ${d.plan.scale}`;
    plans.push(d.plan);
    if (
      all.some((g: any) =>
        Object.values(g.end_details ?? {}).some((e: any) => isBentAnchorage(e)),
      )
    ) {
      const detail = drawing(
        `${span.name} — ancrages et crochets`,
        `BA-A${String(i + 1).padStart(2, "0")}`,
        "détails cotés",
        meta,
      );
      section(detail, m, r, r.spans[i], 248, 63);
      const link = r.stirrup_detail;
      if (link) {
        detail.text(
          211,
          109,
          `Cadres HA${link.phi_mm} · ${link.angle_deg}°`,
          2.5,
        );
        detail.text(
          211,
          115,
          `Retour ${n(link.tail_mm / 10, 1)} cm · Dm ${n(link.mandrel_mm)} mm`,
          2.1,
        );
      }
      const entries = (["bottom", "top"] as const).flatMap((nappe) =>
        groups[nappe].groups.flatMap((g: any, j: number) =>
          Object.entries(g.end_details ?? {}).map(
            ([side, e]: [string, any]) => ({
              g,
              e,
              label: `${nappe === "bottom" ? "B" : "H"}${j + 1} ${side === "left" ? "gauche" : "droit"}`,
            }),
          ),
        ),
      );
      const chosen = entries.find((v) => isBentAnchorage(v.e))!;
      const e = chosen.e,
        ds = scaleFor(
          Math.max(e.extension_mm, e.rise_mm, 2 * e.mandrel_mm),
          66,
        );
      const ox = 25,
        oy = 40;
      detail.line(
        e.points_mm.map(([xx, yy]: [number, number]) => [
          ox + xx / ds,
          oy + yy / ds,
        ]),
        "TENSION",
      );
      detail.dim(
        ox,
        ox + e.extension_mm / ds,
        oy - 6,
        `Projection ${n(e.extension_mm / 1000, 3)} m`,
      );
      detail.circle(
        ox + e.straight_mm / ds,
        oy + e.radius_mm / ds,
        e.mandrel_mm / 2 / ds,
        "DIMENSIONS",
      );
      detail.line(
        [
          [ox + (e.straight_mm + e.mandrel_mm / 2) / ds, oy + e.radius_mm / ds],
          [100, 56],
        ],
        "DIMENSIONS",
      );
      detail.text(
        12,
        29,
        `${chosen.label} · ${chosen.g.count} HA${chosen.g.phi_mm} · 1:${ds}`,
        2.8,
      );
      detail.text(
        106,
        42,
        `Longueur d’ancrage : ${n(e.lbd_mm / 1000, 3)} m`,
        2.4,
      );
      detail.text(
        106,
        49,
        `Longueur développée : ${n(e.length_mm / 1000, 3)} m`,
        2.4,
      );
      detail.text(106, 56, `Mandrin intérieur Dm : ${n(e.mandrel_mm)} mm`, 2.4);
      detail.text(106, 63, `Retour droit : ${n(e.tail_mm / 10, 1)} cm`, 2.4);
      detail.text(
        106,
        70,
        `Projection dans l’appui : ${n(e.extension_mm / 1000, 3)} m`,
        2.4,
      );
      detail.text(
        12,
        122,
        "Repère · forme · lbd / développé (m) · mandrin (mm) · retour (cm)",
        2.4,
      );
      entries
        .slice(0, 6)
        .forEach(({ g, e, label }, j) =>
          detail.text(
            12,
            129 + j * 6,
            `${label} : ${g.count} HA${g.phi_mm} · ${beamEndShapeName(e)} · ${n(e.lbd_mm / 1000, 3)} / ${n(e.length_mm / 1000, 3)} · ${e.mandrel_mm ?? "—"} · ${e.tail_mm ? n(e.tail_mm / 10, 1) : "—"}`,
            2.2,
          ),
        );
      detail.text(
        12,
        168,
        "Ancrages comprimés droits. Cintrages contrôlés selon EC2 8.3 ; aucune réduction favorable liée à la forme.",
        2,
      );
      plans.push(detail.plan);
      for (let start = 6; start < entries.length; start += 22) {
        const continuation = drawing(
          `${span.name} — nomenclature des ancrages`,
          `BA-A${String(i + 1).padStart(2, "0")}-${2 + Math.floor((start - 6) / 22)}`,
          "développés en m",
          meta,
        );
        continuation.text(
          12,
          30,
          "Repère · forme · lbd / développé (m) · mandrin (mm) · retour (cm)",
          2.4,
        );
        entries
          .slice(start, start + 22)
          .forEach(({ g, e, label }, j) =>
            continuation.text(
              12,
              38 + j * 5.5,
              `${label} : ${g.count} HA${g.phi_mm} · ${beamEndShapeName(e)} · ${n(e.lbd_mm / 1000, 3)} / ${n(e.length_mm / 1000, 3)} · ${e.mandrel_mm ?? "—"} · ${e.tail_mm ? n(e.tail_mm / 10, 1) : "—"}`,
              2.2,
            ),
          );
        plans.push(continuation.plan);
      }
    }
    if (rows.length > 4 || trans.length > 3) {
      d.text(202, 154, "Nomenclature complète : plan N.", 2);
      scheduleContinuation(
        plans,
        rows.slice(4),
        trans.slice(3),
        meta,
        `BA-N${i + 1}`,
      );
    }
    const ep = drawing(
      `${span.name} — épure d’arrêt des barres`,
      `BA-E${String(i + 1).padStart(2, "0")}`,
      `abscisses 1:${s}`,
      meta,
    );
    for (const [nappe, top, baseline] of [
      ["bottom", false, 65],
      ["top", true, 137],
    ] as const) {
      const data: { x_m: number; demand_kNm: number; capacity_kNm: number }[] =
        groups[nappe].epure;
      const maximum = Math.max(
        1,
        ...data.flatMap((p) => [p.capacity_kNm, p.demand_kNm]),
      );
      const px = (z: number) => x + (z * 1000) / s,
        py = (v: number) => baseline - (v / maximum) * 21;
      const peakOf = (key: "demand_kNm" | "capacity_kNm") => {
        const value = Math.max(...data.map((p) => p[key]));
        return data
          .filter(
            (p) =>
              Math.abs(p[key] - value) <=
              Math.max(1e-8, Math.abs(value) * 1e-10),
          )
          .reduce((best, p) =>
            Math.abs(p.x_m - L / 2) < Math.abs(best.x_m - L / 2) ? p : best,
          );
      };
      const peak = peakOf("demand_kNm"),
        cap = peakOf("capacity_kNm");
      ep.text(
        12,
        baseline - 34,
        `${top ? "Nappe supérieure" : "Nappe inférieure"} · décalage al = ${n(groups[nappe].shift_m, 3)} m · marge min. ${n(groups[nappe].margin_kNm, 3)} kN·m`,
        2.5,
      );
      // Physical support widths, axes and clear-span faces. Both fields share
      // the same datum and ordinate scale, never independent normalisations.
      for (const [support, z, face] of [
        [i, physical.leftAxis, groups[nappe].domain_m[0]],
        [i + 1, physical.rightAxis, groups[nappe].domain_m[1]],
      ] as const) {
        const half = m.supports[support].width_m / 2;
        ep.polygon(
          [
            [px(z - half), baseline - 25],
            [px(z + half), baseline - 25],
            [px(z + half), baseline + 1],
            [px(z - half), baseline + 1],
          ],
          "SUPPORT_FILL",
        );
        ep.line(
          [
            [px(z), baseline - 26],
            [px(z), baseline + 1],
          ],
          "DIMENSIONS",
          true,
        );
        ep.line(
          [
            [px(face), baseline - 24],
            [px(face), baseline + 1],
          ],
          "DIMENSIONS",
          true,
        );
        ep.dim(
          px(z - half),
          px(z + half),
          baseline + 6,
          `Appui ${support + 1} : ${n(2 * half, 3)} m`,
        );
      }
      // Fill resistance first so the shifted demand remains identifiable.
      for (const [key, layer] of [
        ["capacity_kNm", "CAPACITY_FILL"],
        ["demand_kNm", "DEMAND_FILL"],
      ] as const)
        ep.polygon(
          [
            [px(data[0].x_m), baseline],
            ...data.map((p) => [px(p.x_m), py(p[key])] as [number, number]),
            [px(data.at(-1)!.x_m), baseline],
          ],
          layer,
        );
      ep.line(
        [
          [px(0), baseline],
          [px(L), baseline],
        ],
        "DIMENSIONS",
      );
      for (const [key, layer] of [
        ["demand_kNm", "DEMAND"],
        ["capacity_kNm", "CAPACITY"],
      ] as const)
        ep.line(
          data.map((p) => [px(p.x_m), py(p[key])] as [number, number]),
          layer,
          key === "demand_kNm",
        );
      for (const [p, end] of [
        [data[0], false],
        [data.at(-1)!, true],
      ] as const) {
        ep.circle(px(p.x_m), py(p.demand_kNm), 0.55, "DEMAND");
        ep.text(
          px(p.x_m) + (end ? -2 : 2),
          Math.min(baseline - 1, py(p.demand_kNm) + 4),
          `${n(p.demand_kNm, 3)} / ${n(p.capacity_kNm, 3)}`,
          2.1,
          undefined,
          end ? "right" : "left",
        );
      }
      const interior = (p: typeof peak) =>
        p.x_m > data[0].x_m + 0.08 * L && p.x_m < data.at(-1)!.x_m - 0.08 * L;
      if (interior(peak)) {
        ep.circle(px(peak.x_m), py(peak.demand_kNm), 0.6, "DEMAND");
        const labelX = px(L / 2),
          labelY = py(peak.demand_kNm) + 5;
        ep.line(
          [
            [px(peak.x_m), py(peak.demand_kNm)],
            [labelX, labelY - 2],
          ],
          "DEMAND",
        );
        ep.text(
          labelX,
          labelY,
          `MEd = ${n(peak.demand_kNm, 3)} · x = ${n(peak.x_m, 3)} m`,
          2.1,
          undefined,
          "center",
          "DEMAND",
        );
      }
      if (interior(cap)) {
        ep.circle(px(cap.x_m), py(cap.capacity_kNm), 0.6, "CAPACITY");
        ep.text(
          px(cap.x_m),
          py(cap.capacity_kNm) - 2,
          `MRd = ${n(cap.capacity_kNm, 3)} kN·m`,
          2.1,
          undefined,
          "center",
          "CAPACITY",
        );
      }
      groups[nappe].groups.slice(0, 3).forEach((g: any, j: number) => {
        const yy = baseline + 12 + j * 4;
        for (const seg of steelSegments(r, i, nappe, g.start_m, g.end_m))
          ep.line(
            [
              [px(seg.a), yy],
              [px(seg.b), yy],
            ],
            seg.layer,
          );
        ep.text(
          Math.min(274, px(Math.max(0, g.start_m)) + 2),
          yy - 1,
          `${g.count} HA${g.phi_mm} · ${n(g.length_m, 3)} m`,
          1.9,
          undefined,
          "left",
        );
      });
      if (groups[nappe].groups.length > 3)
        ep.text(
          270,
          baseline + 24,
          "Suite des groupes : nomenclature",
          1.8,
          undefined,
          "right",
        );
    }
    ep.dim(
      pxForSpan(0),
      pxForSpan(L),
      94,
      `leff = ${n(L, 3)} m · ln = ${n(span.ln_m, 3)} m`,
    );
    function pxForSpan(z: number) {
      return x + (z * 1000) / s;
    }
    ep.line(
      [
        [12, 164],
        [20, 164],
      ],
      "DEMAND",
      true,
    );
    ep.text(22, 164, "MEd décalé", 2, undefined, "left", "DEMAND");
    ep.line(
      [
        [79, 164],
        [87, 164],
      ],
      "CAPACITY",
    );
    ep.text(89, 164, "MRd ancré", 2, undefined, "left", "CAPACITY");
    ep.text(
      12,
      170,
      "Moments en valeur absolue (kN·m) ; aux nus : MEd / MRd. Contrôle entre nus ; ancrages vérifiés séparément.",
      2.1,
    );
    plans.push(ep.plan);
  });
  return finish();
}
const accents: Record<string, string> = {
  é: "\\'{e}",
  è: "\\`{e}",
  ê: "\\^{e}",
  à: "\\`{a}",
  â: "\\^{a}",
  ô: "\\^{o}",
  î: "\\^{i}",
  ï: '\\"{i}',
  ù: "\\`{u}",
  û: "\\^{u}",
  ç: "\\c{c}",
  É: "\\'{E}",
  È: "\\`{E}",
  À: "\\`{A}",
  œ: "\\oe{}",
  "’": "'",
  "—": "---",
  "–": "--",
  "·": "$\\cdot$",
  "×": "$\\times$",
  "²": "$^2$",
  "³": "$^3$",
  "≤": "$\\leq$",
  "≥": "$\\geq$",
};
export function escapePlanTex(value: string) {
  return value.replace(
    /[\\{}%$#&_~^éèêàâôîïùûçÉÈÀœ’—–·×²³≤≥]/g,
    (c) =>
      accents[c] ??
      {
        "\\": "\\textbackslash{}",
        "~": "\\textasciitilde{}",
        "^": "\\textasciicircum{}",
      }[c] ??
      "\\" + c,
  );
}
export function planTikz(
  plan: RCPlan,
  standalone = false,
  renderText?: (item: Extract<PlanPrimitive, { kind: "text" }>) => string,
): string {
  const body = plan.items
    .map((p) => {
      const color =
        p.kind === "text" ? "#000000" : (PLAN_COLORS[p.layer] ?? "#111111");
      const ink = `{rgb,255:red,${parseInt(color.slice(1, 3), 16)};green,${parseInt(color.slice(3, 5), 16)};blue,${parseInt(color.slice(5, 7), 16)}}`;
      const style = `draw=${ink},line width=${weights[p.layer] ?? 0.18}mm${p.kind === "line" && p.dash ? ",dashed" : ""}`;
      if (p.kind === "polygon")
        return `\\path[fill=${ink},draw=none] ${p.points.map(([x, y]) => `(${n(x, 4)},${n(y, 4)})`).join(" -- ")} -- cycle;`;
      if (p.kind === "line")
        return `\\draw[${style}] ${p.points.map(([x, y]) => `(${n(x, 4)},${n(y, 4)})`).join(" -- ")};`;
      if (p.kind === "circle")
        return `\\draw[${style}${p.filled || ["STEEL", "TENSION", "COMPRESSION"].includes(p.layer) ? `,fill=${ink}` : ""}] (${n(p.x, 4)},${n(p.y, 4)}) circle (${n(p.r, 4)}mm);`;
      const type = typography(p.text, { latex: p.latex });
      const content = renderText
        ? renderText(p)
        : type.kind === "latex"
          ? (p.latex ?? `$${type.latex}$`)
          : type.runs
              .map((r) =>
                r.script
                  ? `\\text${r.script === "sub" ? "sub" : "super"}script{${escapeTextTex(r.text)}}`
                  : escapeTextTex(r.text),
              )
              .join("");
      return `\\node[text=${ink},anchor=${p.anchor === "center" ? "center" : p.anchor === "right" ? "east" : "west"},inner sep=0pt,font=\\fontsize{${n((p.size * 72) / 25.4, 3)}}{${n((p.size * 1.2 * 72) / 25.4, 3)}}\\selectfont${p.bold ? "\\bfseries" : ""}] at (${n(p.x, 4)},${n(p.y, 4)}) {${content}};`;
    })
    .join("\n");
  return `${standalone ? "\\documentclass{standalone}\n\\usepackage[no-math]{fontspec}\n\\setmainfont{Arial}\n\\usepackage{tikz}\n" : ""}\\usepackage{amsmath}\n\\begin{document}\n\\begin{tikzpicture}[x=1mm,y=-1mm]\n\\path[use as bounding box] (0,0) rectangle (${plan.width},${plan.height});\n${body}\n\\end{tikzpicture}\n\\end{document}`;
}

export function rcPlans(m: RCModel, r: RCResult, meta: PlanMetadata): RCPlan[] {
  return standardRCPlans(m, r, meta);
}
