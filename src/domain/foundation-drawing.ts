import {
  standardPlanPairs,
  copyPlanView,
  markCircle,
  integerSpacing,
  planDecimal,
  type ScheduleBar,
} from "./rc/standard-plan";
import { soilIntervals, type SoilLayer } from "./foundation-soil";
import {
  foundationEmbedmentSvg,
  type SoilFooting,
} from "./foundation-embedment-drawing";
import { drawing, scaleFor, type PlanMetadata } from "./rc/plans";
import { num, type Foundation, type design } from "./foundation";

type FoundationResult = ReturnType<typeof design>;
type GroundResult = FoundationResult["geo"];
type BarAxis = NonNullable<FoundationResult["rc"]>["axes"][number];

export function foundationBarPositions(
  axis: BarAxis,
  strip: boolean,
  middle: number,
  extent: number,
  cover: number,
  radius: number,
  scale: number,
) {
  return Array.from({ length: axis.count }, (_, i) =>
    strip
      ? middle + (i - (axis.count - 1) / 2) * axis.spacing * scale
      : middle - extent / 2 + cover + radius + i * axis.spacing * scale,
  );
}

export function foundationBarSection(
  hook: BarAxis["hook"],
  x1: number,
  x2: number,
  barY: number,
  cover: number,
  mm: number,
): [number, number][] {
  if (!hook)
    return [
      [x1 + cover, barY],
      [x2 - cover, barY],
    ];
  const offset = hook.endOffset * mm,
    bendRadius = hook.radius * mm,
    rise = hook.rise * mm;
  const left = x1 + offset;
  const right = x2 - offset;
  const arc = (end: number, sign: 1 | -1) =>
    Array.from({ length: 13 }, (_, j): [number, number] => {
      const theta = (j * Math.PI) / 24;
      return [
        end + sign * bendRadius * (1 - Math.cos(theta)),
        barY - bendRadius * (1 - Math.sin(theta)),
      ];
    });
  return [
    [left, barY - rise],
    ...arc(left, 1),
    ...arc(right, -1).reverse(),
    [right, barY - rise],
  ];
}

export function foundationGeometrySvg(
  f: Foundation,
  strip: boolean,
  geo: GroundResult,
) {
  const length = strip ? 1 : f.L;
  const scale = Math.min(142 / f.B, 113 / length);
  const width = f.B * scale;
  const depth = length * scale;
  const supportWidth = Math.min(f.b, f.B) * scale;
  const supportDepth = strip ? depth : Math.min(f.l, length) * scale;
  const cx = 110,
    cy = 91;
  const left = cx - width / 2,
    right = cx + width / 2;
  const top = cy - depth / 2,
    bottom = cy + depth / 2;
  const sectionScale = Math.min(165 / f.B, 49 / f.h);
  const sectionWidth = f.B * sectionScale,
    thickness = f.h * sectionScale;
  const stem = Math.min(f.b, f.B) * sectionScale;
  const controlling = geo.allRows.reduce((a, b) =>
    Math.abs(b.signedE ?? 0) > Math.abs(a.signedE ?? 0) ||
    (Math.abs(b.signedE ?? 0) === Math.abs(a.signedE ?? 0) && b.V > a.V)
      ? b
      : a,
  );
  const e = controlling.signedE;
  const offset =
    e === null ? 0 : Math.max(-width / 2, Math.min(width / 2, e * scale));
  const loadX = cx + offset;
  const effectiveWidth =
    e === null ? 0 : Math.max(0, width - 2 * Math.abs(e) * scale);
  const text = (
    x: number,
    y: number,
    value: string,
    anchor = "middle",
    size = 11,
  ) =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="#111827">${value}</text>`;
  const line = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color = "#334155",
  ) => `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${color}"/>`;
  const rect = (x: number, y: number, w: number, h: number, fill: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#334155"/>`;
  const sx = 354,
    base = 132,
    footingTop = base - thickness;
  const sx1 = sx - sectionWidth / 2,
    sx2 = sx + sectionWidth / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="218" viewBox="0 0 480 218">
    <rect width="480" height="218" fill="#fff"/>
    ${text(110, 16, "Vue en plan · " + controlling.label.split(" · ")[0])}
    ${controlling.label.includes(" · ") ? text(110, 28, controlling.label.split(" · ").slice(1).join(" · "), "middle", 8) : ""}
    ${rect(left, top, width, depth, "#f1f5f9")}
    ${effectiveWidth > 0 && effectiveWidth < width ? `<rect x="${loadX - effectiveWidth / 2}" y="${top}" width="${effectiveWidth}" height="${depth}" fill="#dbeafe" stroke="#2563eb" stroke-dasharray="4 3"/>` : ""}
    ${rect(cx - supportWidth / 2, cy - supportDepth / 2, supportWidth, supportDepth, "none")}
    <path d="M${left - 11} ${cy}H${right + 13} M${cx} ${top - 8}V${bottom + 6}" stroke="#64748b" stroke-dasharray="4 3"/>
    <circle cx="${cx}" cy="${cy}" r="3" fill="#111827"/>
    ${e === null ? "" : `<circle cx="${loadX}" cy="${cy}" r="5" fill="none" stroke="#1d4ed8" stroke-width="2"/>`}
    ${offset === 0 ? "" : line(cx, cy, loadX, cy, "#1d4ed8")}
    ${text(right + 16, cy - 5, "+B", "start")}${text(left - 9, cy - 5, "A", "end")}${text(right + 16, cy + 12, "A", "start")}
    ${line(left, bottom + 15, right, bottom + 15)}${line(left, bottom + 10, left, bottom + 19)}${line(right, bottom + 10, right, bottom + 19)}
    ${text(cx, bottom + 30, "B = " + num(f.B) + " m")}
    ${text(right + 8, top + 8, strip ? "1 m" : "L = " + num(length) + " m", "start")}
    ${text(sx, 16, "Coupe A–A dans la direction B")}
    ${rect(sx1, footingTop, sectionWidth, thickness, "#e2e8f0")}
    ${rect(sx - stem / 2, footingTop - 29, stem, 29, "#f1f5f9")}
    ${line(sx1 - 8, base, sx2 + 8, base)}
    ${text(sx, 154, "h = " + num(f.h) + " m · b = " + num(f.b) + " m")}
    ${text(240, 194, e === null ? "Résultante non définie" : "Centre O •  Résultante V ◯  ·  eB signé = " + num(e) + " m")}
    ${text(240, 211, e !== null && Math.abs(e) > f.B / 2 ? "Résultante hors emprise, repère projeté au bord" : "Aire efficace A′ = " + num(controlling.effective) + (strip ? " m²/m" : " m²"))}
  </svg>`;
}

export function foundationReinforcementPlan(
  f: Foundation,
  strip: boolean,
  concrete: string,
  result: Pick<FoundationResult, "rc" | "geotechnicalOK" | "baIssues">,
  meta: PlanMetadata,
) {
  if (!result.rc || !result.geotechnicalOK || result.baIssues.length)
    return undefined;
  const axes = result.rc.axes;
  const length = strip ? 1 : f.L;
  const scale = Math.max(
    scaleFor(f.B * 1000, 112),
    scaleFor(length * 1000, 99),
    scaleFor(f.h * 1000, 22),
  );
  const k = 1000 / scale,
    b = f.B * k,
    l = length * k,
    h = f.h * k;
  const cover = f.cover / scale,
    radius = f.phi / (2 * scale);
  const plate = drawing(
    "Ferraillage inférieur de la semelle",
    "SEM-01",
    "1:" + scale,
    meta,
  );
  const { line, rect, dim, text, circle } = plate;
  const cx = 78,
    cy = 87,
    x = cx - b / 2,
    y = cy - l / 2;
  text(
    12,
    30,
    strip ? "Plan de la bande de 1 m" : "Vue en plan des nappes inférieures",
    3,
  );
  rect(x, y, b, l);
  rect(
    cx - (f.b * k) / 2,
    strip ? y : cy - (f.l * k) / 2,
    f.b * k,
    strip ? l : f.l * k,
  );
  const positions = (axis: BarAxis, middle: number, extent: number) =>
    foundationBarPositions(axis, strip, middle, extent, cover, radius, k);
  for (const [i, a] of axes.entries()) {
    const layer = i === 0 ? "TENSION" : "COMPRESSION";
    const start = i === 0 ? x : y;
    const extent = i === 0 ? b : l;
    const offset = a.hook ? a.hook.endOffset / scale : cover;
    for (const pos of positions(a, i === 0 ? cy : cx, i === 0 ? l : b)) {
      const point = (v: number): [number, number] =>
        i === 0 ? [v, pos] : [pos, v];
      const first = point(start + offset);
      const last = point(start + extent - offset);
      line([first, last], layer);
      if (a.hook) {
        circle(...first, radius, layer);
        circle(...last, radius, layer);
      }
    }
  }
  line(
    [
      [x - 5, cy],
      [x + b + 5, cy],
    ],
    "DIMENSIONS",
    true,
  );
  text(x - 6, cy - 2, "A", 2.3, undefined, "right");
  text(x + b + 6, cy - 2, "A", 2.3);
  if (!strip) {
    line(
      [
        [cx, y - 5],
        [cx, y + l + 5],
      ],
      "DIMENSIONS",
      true,
    );
    text(cx + 2, y - 5, "B", 2.3);
    text(cx + 2, y + l + 5, "B", 2.3);
  }
  dim(x, x + b, y + l + 10, num(f.B) + " m");
  const dimL = x + b + 13;
  line(
    [
      [dimL, y],
      [dimL, y + l],
    ],
    "DIMENSIONS",
  );
  line(
    [
      [dimL - 2, y],
      [dimL + 2, y],
    ],
    "DIMENSIONS",
  );
  line(
    [
      [dimL - 2, y + l],
      [dimL + 2, y + l],
    ],
    "DIMENSIONS",
  );
  text(dimL + 3, cy - 5, num(length) + " m (L)", 2.2);

  for (const [i, a] of axes.entries()) {
    const depth = f.h * k,
      width = i === 0 ? b : l,
      sectionX = 218,
      cross = i === 0 ? f.b : f.l;
    const x1 = sectionX - width / 2,
      x2 = sectionX + width / 2,
      sy = strip ? 78 : 72 + i * 48;
    text(
      155,
      sy - depth - 13,
      i === 0 ? "Coupe A–A · sens B" : "Coupe B–B · sens L",
      3,
    );
    rect(x1, sy - depth, width, depth);
    rect(sectionX - (cross * k) / 2, sy - depth - 7, cross * k, 7);
    const barY = sy - cover - radius * (1 + 2 * i);
    const layer = i === 0 ? "TENSION" : "COMPRESSION";
    line(foundationBarSection(a.hook, x1, x2, barY, cover, 1 / scale), layer);
    const other = axes[1 - i];
    if (other)
      for (const pos of positions(other, sectionX, width))
        circle(
          pos,
          sy - cover - radius * (1 + 2 * (1 - i)),
          radius,
          i === 0 ? "COMPRESSION" : "TENSION",
        );
    text(x2 + 4, sy - depth / 2, "h " + num(f.h) + " m", 2.1);
    dim(x1, x2, sy + 8, num(i === 0 ? f.B : length) + " m");
  }
  text(155, 138, "Nappes et formes de barres", 3);
  text(
    155,
    144,
    `${concrete} · B500 · Enrobage nominal ${num(f.cover)} mm`,
    2.5,
  );
  for (const [i, a] of axes.entries()) {
    const hook = a.hook;
    const barLength =
      (i === 0 ? f.B : length) +
      (hook
        ? 2 * (hook.developed - hook.endOffset - hook.radius)
        : -2 * f.cover) /
        1000;
    const y0 = 150 + i * 9;
    const label = `${a.label}  |  ${a.count} HA${f.phi}${strip ? " / m" : ""}  |  e = ${num(100 * a.spacing)} cm  |  ${hook ? "développé" : "barre droite"} ${num(barLength)} m`;
    line(
      [
        [155, y0],
        [162, y0],
      ],
      i === 0 ? "TENSION" : "COMPRESSION",
    );
    text(165, y0, label, 2.3);
    if (hook)
      text(
        165,
        y0 + 4,
        `2 crochets à 90° · mandrin Ø ${num(hook.mandrel)} mm · retour ${num(hook.tail)} mm`,
        2.2,
      );
  }
  text(
    155,
    169,
    strip
      ? "Nappe longitudinale, chaînage et attentes à détailler."
      : "Nappe B sous la nappe L. Attentes du poteau à détailler.",
    2.3,
  );
  return plate.plan;
}

export function foundationSoilSvg(
  layers: SoilLayer[],
  embedment: number,
  footing?: SoilFooting,
) {
  if (footing) return foundationEmbedmentSvg(layers, embedment, footing);
  const rows = soilIntervals(layers);
  const depth = rows.at(-1)?.bottom ?? 0;
  if (!depth) return "";
  const height = Math.max(248, 48 + rows.length * 19);
  const top = 29;
  const scale = (height - 60) / Math.max(depth, embedment);
  const at = (z: number) => top + z * scale;
  const escape = (s: string) =>
    s.replace(/[<>&]/g, (char) =>
      char === "<" ? "&lt;" : char === ">" ? "&gt;" : "&amp;",
    );
  const text = (x: number, y: number, value: string) =>
    `<text x="${x}" y="${y}" fill="#172033" font-size="11">${escape(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${height}" viewBox="0 0 480 ${height}">
    <rect width="480" height="${height}" fill="#fff"/>
    ${text(12, 17, "Coupe stratigraphique · profondeur sous le terrain après travaux")}
    ${rows.map((r) => `<rect x="16" y="${at(r.top)}" width="180" height="${r.thickness * scale}" fill="${r.color}" stroke="#354154" stroke-width=".7"/>`).join("")}
    <line x1="16" x2="211" y1="${at(embedment)}" y2="${at(embedment)}" stroke="#172033" stroke-width="1.4" stroke-dasharray="5 3"/>
    ${rows
      .map((r, i) => {
        const y = 42 + i * 19;
        return `<rect x="224" y="${y - 9}" width="11" height="10" rx="1" fill="${r.color}" stroke="#354154" stroke-width=".6"/>
      ${text(243, y, `${num(r.top)}–${num(r.bottom)} m · ${(r.name || "Couche " + r.number).slice(0, 28)}`)}`;
      })
      .join("")}
    ${text(12, height - 13, `Trait pointillé · base de la semelle D = ${num(embedment)} m${embedment > depth ? " · sous le profil renseigné" : ""}`)}
  </svg>`;
}

/** Complete two-page pair; the calculation gate is shared with the measured view. */
export function foundationReinforcementPlans(
  f: Foundation,
  strip: boolean,
  concrete: string,
  result: Pick<FoundationResult, "rc" | "geotechnicalOK" | "baIssues">,
  meta: PlanMetadata,
) {
  const original = foundationReinforcementPlan(
    f,
    strip,
    concrete,
    result,
    meta,
  );
  if (!original || !result.rc) return [];
  const length = strip ? 1 : f.L;
  const rows: ScheduleBar[] = result.rc.axes.map((a, i) => {
    const X = i === 0 ? f.B : length,
      hook = a.hook;
    const L =
      X +
      (hook
        ? 2 * (hook.developed - hook.endOffset - hook.radius)
        : -2 * f.cover) /
        1000;
    const points = foundationBarSection(hook, 0, X, 0, f.cover / 1000, 0.001);
    return {
      mark: a.label,
      role: `Nappe inférieure · sens ${a.label}${strip ? " · bande de 1 m" : ""}`,
      count: a.count,
      phi: f.phi,
      length: L,
      spacing: integerSpacing(a.spacing, Math.min(0.25, 2 * f.h)),
      points,
      dimensions: hook
        ? [X - (2 * hook.endOffset) / 1000, hook.rise / 1000]
        : [L],
      mandrel: hook?.mandrel,
    };
  });
  return standardPlanPairs(
    "Semelle · plan de ferraillage",
    "SEM-01",
    meta,
    rows,
    `Quantités ${strip ? "par bande de 1 m" : "pour une semelle"} · acier B500`,
    [
      `${concrete} ; acier B500 ; enrobage nominal ${planDecimal(f.cover, 0)} mm. Nappe B sous la nappe L.`,
      "Repères cerclés : nomenclature sur la seconde feuille. Longueurs à l’axe, développés incluant les crochets calculés.",
      ...result.rc.axes.map(
        (a) =>
          `${a.label} : ${a.hook ? `2 crochets à 90°, mandrin ${a.hook.mandrel} mm, retour ${planDecimal(a.hook.tail / 1000)} m.` : "ancrage droit suffisant selon le critère calculé."}`,
      ),
      strip
        ? "Nappe longitudinale, chaînage et attentes à détailler ; quantités partielles."
        : "Attentes du poteau et jonction à détailler ; elles sont exclues de cette nomenclature.",
      "Durabilité, nœuds et dispositions restantes à justifier avant exécution.",
    ],
    (d) => {
      copyPlanView(
        d,
        original,
        (p) =>
          p.layer !== "FRAME" &&
          (p.kind === "text"
            ? p.y >= 30 && p.y < 135
            : p.kind === "circle"
              ? p.y >= 30 && p.y < 135
              : p.points.every((v) => v[1] >= 30 && v[1] < 135)),
      );
      rows.forEach((a, i) => {
        markCircle(d, a.mark, 147, 72 + i * 47);
        const scale = Number(original.scale.split(":")[1]);
        d.line(
          [
            [150.1, 72 + i * 47],
            [
              218,
              (strip ? 78 : 72 + i * 48) -
                (f.cover + f.phi * (0.5 + i)) / scale,
            ],
          ],
          i === 0 ? "TENSION" : "COMPRESSION",
        );
      });
    },
    original.scale,
  );
}
