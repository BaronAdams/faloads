import type { RCWallModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import { drawing, scaleFor, type PlanMetadata, type RCPlan } from "./plans";
import { wallTopPlan } from "./wall-top-plan";
import {
  drawU,
  drawPin,
  drawTieWire,
  transversePlan,
  transverseRules,
  type TransverseDetail,
} from "./transverse-details";

type Rect = { x: number; y: number; w: number; h: number };
type D = ReturnType<typeof drawing>;
const f = (v: number) => Number(v.toFixed(3)).toLocaleString("fr-FR");
const vertical = "STEEL",
  horizontal = "COMPRESSION";
export function wallPlanRectangles(m: RCWallModel): Rect[] {
  const g = m.geometry,
    t = g.thickness_m;
  return [
    { x: 0, y: -t / 2, w: g.length_m, h: t },
    ...(g.stiffeners ?? []).map((r) => ({
      x: r.position_m,
      y:
        r.side === "both"
          ? -r.length_m / 2
          : r.side === "A"
            ? -t / 2
            : t / 2 - r.length_m,
      w: r.thickness_m,
      h: r.length_m,
    })),
  ];
}
/** Union boundary: the T/cross intersections have no fictitious concrete face. */
export function wallPlanBoundary(rects: Rect[]): [number, number][][] {
  const xs = [...new Set(rects.flatMap((r) => [r.x, r.x + r.w]))].sort(
    (a, b) => a - b,
  );
  const ys = [...new Set(rects.flatMap((r) => [r.y, r.y + r.h]))].sort(
    (a, b) => a - b,
  );
  const inside = (i: number, j: number) =>
    i >= 0 &&
    j >= 0 &&
    i < xs.length - 1 &&
    j < ys.length - 1 &&
    rects.some(
      (r) =>
        (xs[i] + xs[i + 1]) / 2 > r.x - 1e-9 &&
        (xs[i] + xs[i + 1]) / 2 < r.x + r.w + 1e-9 &&
        (ys[j] + ys[j + 1]) / 2 > r.y - 1e-9 &&
        (ys[j] + ys[j + 1]) / 2 < r.y + r.h + 1e-9,
    );
  const edges: [number, number][][] = [];
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++)
      if (inside(i, j)) {
        if (!inside(i, j - 1))
          edges.push([
            [xs[i], ys[j]],
            [xs[i + 1], ys[j]],
          ]);
        if (!inside(i, j + 1))
          edges.push([
            [xs[i], ys[j + 1]],
            [xs[i + 1], ys[j + 1]],
          ]);
        if (!inside(i - 1, j))
          edges.push([
            [xs[i], ys[j]],
            [xs[i], ys[j + 1]],
          ]);
        if (!inside(i + 1, j))
          edges.push([
            [xs[i + 1], ys[j]],
            [xs[i + 1], ys[j + 1]],
          ]);
      }
  return edges;
}
/** Maximum design spacing is respected. No cutting lengths or order quantities inferred. */
export function wallBarPositions(
  length: number,
  axis: number,
  spacing: number,
): number[] {
  const a = Math.min(axis, length / 2),
    free = Math.max(0, length - 2 * a);
  const intervals = Math.max(1, Math.ceil(free / spacing));
  return Array.from(
    { length: free > 1e-9 ? intervals + 1 : 1 },
    (_, i) => a + (free * i) / intervals,
  );
}
function sampled(values: number[], max = 48) {
  if (values.length <= max) return values;
  return Array.from(
    { length: max },
    (_, i) => values[Math.round((i * (values.length - 1)) / (max - 1))],
  );
}
export function wallPlanReinforcement(
  rects: Rect[],
  r: RCResult,
  c: number,
  max = 128,
) {
  const s = r.reinforcement;
  c += (s.linkOffset_mm ?? 0) / 1000;
  const dots = new Map<string, [number, number]>(),
    lines: [number, number][][] = [];
  rects.forEach((rect, i) => {
    const alongX = i === 0,
      a = c + s.phi_mm / 2000,
      ah = c + s.phi_mm / 1000 + s.horizontalPhi_mm / 2000;
    const long = alongX ? rect.w : rect.h,
      thick = alongX ? rect.h : rect.w;
    for (const at of sampled(
      wallBarPositions(long, a, s.spacing_cm / 100),
      max,
    ))
      for (const face of [a, thick - a]) {
        const q: [number, number] = alongX
          ? [rect.x + at, rect.y + face]
          : [rect.x + face, rect.y + at];
        dots.set(q.map((v) => v.toFixed(7)).join(","), q);
      }
    for (const face of [ah, thick - ah])
      lines.push(
        alongX
          ? [
              [rect.x + c, rect.y + face],
              [rect.x + rect.w - c, rect.y + face],
            ]
          : [
              [rect.x + face, rect.y + c],
              [rect.x + face, rect.y + rect.h - c],
            ],
      );
  });
  return { vertical: [...dots.values()], horizontal: lines };
}
export function wallTiePositions(
  length: number,
  axis: number,
  barSpacing: number,
  maximumPitch: number,
) {
  const bars = wallBarPositions(length, axis, barSpacing);
  const pitch = bars.length > 1 ? bars[1] - bars[0] : maximumPitch;
  const every = Math.max(1, Math.floor((maximumPitch + 1e-10) / pitch));
  return bars.filter((_, i) => i % every === 0 || i === bars.length - 1);
}
function vdim(d: D, x: number, y: number, h: number, label: string) {
  d.line(
    [
      [x, y],
      [x, y + h],
    ],
    "DIMENSIONS",
  );
  for (const yy of [y, y + h])
    d.line(
      [
        [x - 1.5, yy],
        [x + 1.5, yy],
      ],
      "DIMENSIONS",
    );
  d.text(x - 2, y + h / 2, label, 2.3, undefined, "right");
}
function tag(d: D, x: number, y: number, label: string) {
  d.circle(x, y, 2.4, "TEXT");
  d.text(x, y, label, 2.2, undefined, "center");
}
function elevation(
  d: D,
  m: RCWallModel,
  r: RCResult,
  length: number,
  prefix: string,
) {
  const H = m.geometry.height_m,
    cnom = (m.detailing.cnom_mm + (r.reinforcement.linkOffset_mm ?? 0)) / 1000,
    s = r.reinforcement;
  const ratio = Math.max(scaleFor(length * 1000, 140), scaleFor(H * 1000, 66));
  const w = (length * 1000) / ratio,
    h = (H * 1000) / ratio,
    x = 25 + (140 - w) / 2,
    y = 42 + (66 - h) / 2;
  d.text(15, 30, `${prefix} · ÉLÉVATION DES NAPPES`, 3.1);
  d.text(15, 35, `Deux parements identiques · échelle 1:${ratio}`, 2.3);
  d.rect(x, y, w, h);
  const a = cnom + s.phi_mm / 2000;
  for (const xx of sampled(wallBarPositions(length, a, s.spacing_cm / 100)))
    d.line(
      [
        [x + (xx * 1000) / ratio, y + (cnom * 1000) / ratio],
        [x + (xx * 1000) / ratio, y + h - (cnom * 1000) / ratio],
      ],
      vertical,
    );
  for (const yy of sampled(
    wallBarPositions(
      H,
      cnom + s.horizontalPhi_mm / 2000,
      s.horizontalSpacing_cm / 100,
    ),
  ))
    d.line(
      [
        [x + (cnom * 1000) / ratio, y + h - (yy * 1000) / ratio],
        [x + w - (cnom * 1000) / ratio, y + h - (yy * 1000) / ratio],
      ],
      horizontal,
    );
  const detail = wallTransverseDetail(m, r),
    links = transverseRules(detail);
  if (detail.required)
    for (const xx of sampled(
      wallTiePositions(length, a, s.spacing_cm / 100, links.sx),
      40,
    ))
      for (const yy of sampled(wallBarPositions(H, cnom, links.sy), 30)) {
        const px = x + (xx * 1000) / ratio,
          py = y + h - (yy * 1000) / ratio;
        d.circle(px, py, 0.6, "STIRRUPS");
      }
  for (const xx of sampled(wallBarPositions(length, a, s.spacing_cm / 100), 16))
    for (const yy of sampled(
      wallBarPositions(
        H,
        cnom + s.horizontalPhi_mm / 2000,
        s.horizontalSpacing_cm / 100,
      ),
      12,
    ))
      drawTieWire(d, x + (xx * 1000) / ratio, y + h - (yy * 1000) / ratio);
  d.dim(x, x + w, 117, `${f(length)} m`);
  vdim(d, 20, y, h, `${f(H)} m`);
  // The cut lies at a generic level; horizontal bars are projected onto A–A.
  d.line(
    [
      [x - 3, y + h * 0.55],
      [x + w + 3, y + h * 0.55],
    ],
    "DIMENSIONS",
    true,
  );
  tag(d, x - 5, y + h * 0.55, "A");
  tag(d, x + w + 5, y + h * 0.55, "A");
  if (prefix === "V")
    for (const [i, st] of (m.geometry.stiffeners ?? []).entries()) {
      const xx = x + ((st.position_m + st.thickness_m / 2) * 1000) / ratio;
      d.line(
        [
          [xx, y],
          [xx, y + h],
        ],
        "DIMENSIONS",
        true,
      );
    }
  return ratio;
}
function section(
  d: D,
  m: RCWallModel,
  r: RCResult,
  index: number,
  rects: Rect[],
) {
  const g = m.geometry,
    st = index < 0 ? undefined : g.stiffeners![index],
    s = r.reinforcement,
    c = m.detailing.cnom_mm / 1000;
  const length = st?.length_m ?? g.length_m,
    thickness = st?.thickness_m ?? g.thickness_m;
  const minY = Math.min(...rects.map((v) => v.y)),
    maxY = Math.max(...rects.map((v) => v.y + v.h));
  const ratio = Math.max(
    scaleFor(length * 1000, 140),
    scaleFor((maxY - minY) * 1000, 24),
  );
  const x = 25 + (140 - (length * 1000) / ratio) / 2,
    y = 141 + (24 - ((maxY - minY) * 1000) / ratio) / 2 - (minY * 1000) / ratio;
  const p = ([xx, yy]: number[]): [number, number] => [
    x + (xx * 1000) / ratio,
    y + (yy * 1000) / ratio,
  ];
  d.text(15, 132, `A–A · COUPE HORIZONTALE · 1:${ratio}`, 3.1);
  d.text(
    15,
    137,
    st
      ? "Jonction pointillée · horizontales en projection"
      : "Verticales en section · horizontales en projection",
    2.2,
  );
  for (const edge of wallPlanBoundary(rects)) d.line(edge.map(p));
  const steel = wallPlanReinforcement(rects, r, c, 48);
  for (const line of steel.horizontal) d.line(line.map(p), horizontal);
  for (const point of steel.vertical) {
    const at = p(point);
    d.circle(at[0], at[1], 0.45, vertical);
  }
  wallPlanAuxiliary(d, m, r, rects, p, ratio);
  d.dim(x, x + (length * 1000) / ratio, 171, `${f(length)} m`);
  if (index < 0) {
    const labels = (g.stiffeners ?? [])
      .map((rr, i) => ({
        name: `R${i + 1}`,
        target: x + ((rr.position_m + rr.thickness_m / 2) * 1000) / ratio,
        top: y + (rects[i + 1].y * 1000) / ratio,
      }))
      .sort((a, b) => a.target - b.target);
    const positions: number[] = [];
    labels.forEach((label, i) =>
      positions.push(Math.max(label.target, i ? positions[i - 1] + 9 : 16)),
    );
    for (let i = positions.length - 1; i >= 0; i--)
      positions[i] = Math.min(
        positions[i],
        i === positions.length - 1 ? 173 : positions[i + 1] - 9,
      );
    labels.forEach((label, i) => {
      d.text(positions[i], 140, label.name, 2.2, undefined, "center");
      d.line(
        [
          [positions[i], 142],
          [label.target, label.top],
        ],
        "DIMENSIONS",
      );
    });
  }
  const intervals =
    index < 0
      ? (g.stiffeners ?? []).map((rr) => [
          rr.position_m,
          rr.position_m + rr.thickness_m,
        ])
      : [];
  const bounds = [0, ...intervals.sort((a, b) => a[0] - b[0]).flat(), length];
  const gaps = [];
  for (let i = 0; i < bounds.length; i += 2)
    if (bounds[i + 1] - bounds[i] > 0.1) gaps.push([bounds[i], bounds[i + 1]]);
  const gap = gaps.sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
  if (gap) {
    const [bx, by] = p([(gap[0] + gap[1]) / 2, -thickness / 2]);
    d.line(
      [
        [bx, by],
        [bx, by - 2],
      ],
      "DIMENSIONS",
    );
    tag(d, bx, by - 4, "B");
  }
  for (const end of [0, length]) {
    const [jx, jy] = p([end, 0]);
    d.text(
      jx + (end ? 3 : -3),
      jy,
      "J",
      2.2,
      undefined,
      end ? "left" : "right",
    );
  }
  if (index >= 0 && st) {
    const at =
      st.side === "both"
        ? st.length_m / 2 - g.thickness_m / 2
        : st.side === "A"
          ? 0
          : st.length_m - g.thickness_m;
    const [xx, yy] = p([at, -thickness / 2]);
    d.line(
      [
        [xx, yy - 3],
        [xx, yy + (thickness * 1000) / ratio + 3],
      ],
      "DIMENSIONS",
      true,
    );
    d.line(
      [
        [xx + (g.thickness_m * 1000) / ratio, yy - 3],
        [
          xx + (g.thickness_m * 1000) / ratio,
          yy + (thickness * 1000) / ratio + 3,
        ],
      ],
      "DIMENSIONS",
      true,
    );
  }
  return ratio;
}
function notesAndDetail(
  d: D,
  m: RCWallModel,
  r: RCResult,
  id: string,
  t: number,
) {
  const s = r.reinforcement,
    c = m.detailing.cnom_mm + (s.linkOffset_mm ?? 0);
  d.text(186, 30, "REPÈRES · CHAQUE PAREMENT", 3.1);
  for (const [j, label, phi, spacing] of [
    [0, "V", s.phi_mm, s.spacing_cm],
    [1, "H", s.horizontalPhi_mm, s.horizontalSpacing_cm],
  ] as const) {
    const y = 42 + j * 7;
    d.text(186, y, id === "V" ? `${label}1` : `${id}-${label}1`, 2.6);
    d.text(209, y, label === "V" ? "Verticales" : "Horizontales", 2.3);
    d.text(241, y, `HA${phi} / ${f(spacing)} cm`, 2.5);
  }
  d.text(186, 60, `Aciers verticaux : ${f(s.As_face_cm2_m)} cm²/m/face`, 2.2);
  d.text(
    186,
    66,
    `Aciers horizontaux : ${f(s.Ash_face_cm2_m)} cm²/m/face`,
    2.2,
  );
  d.text(186, 73, `Enrobage nominal : ${f(m.detailing.cnom_mm)} mm`, 2.4);
  d.text(
    186,
    79,
    `Béton C${f(m.materials.fck)} · acier ${f(m.materials.fyk)} MPa`,
    2.3,
  );
  d.text(186, 91, "DÉTAIL B · COUCHES V/H", 3.1);
  const ratio = Math.max(10, scaleFor(t * 1000, 23)),
    len = 0.6,
    x = 203,
    y = 102,
    w = (len * 1000) / ratio,
    h = (t * 1000) / ratio;
  d.text(186, 97, `Coupe locale · échelle 1:${ratio}`, 2.2);
  d.rect(x, y, w, h);
  const av = (c + s.phi_mm / 2) / ratio,
    ah = (c + s.phi_mm + s.horizontalPhi_mm / 2) / ratio;
  for (const yy of [y + av, y + h - av])
    for (const xx of sampled(
      wallBarPositions(len, (c + s.phi_mm / 2) / 1000, s.spacing_cm / 100),
      8,
    ))
      d.circle(x + (xx * 1000) / ratio, yy, 0.65, vertical);
  for (const yy of [y + ah, y + h - ah])
    d.line(
      [
        [x + c / ratio, yy],
        [x + w - c / ratio, yy],
      ],
      horizontal,
    );
  d.text(186, 130, `Épaisseur : ${f(t)} m`, 2.3);
  d.text(186, 136, "Rouge : V près des parements", 2.3);
  d.text(186, 142, "Bleu : H à l’intérieur des verticales", 2.3);
  d.text(186, 148, "RIVES ET MAINTIEN · BA-VD", 3.1);
  // A U is deliberately unnumbered: no uncalculated bar diameter/anchorage claimed.
  d.line(
    [
      [187, 157],
      [187, 154],
      [199, 154],
      [199, 157],
    ],
    "STIRRUPS",
    true,
  );
  d.text(204, 155, "U / E / C / L : voir détails BA-VD", 2.2);
  d.text(186, 162, "Ancrages et recouvrements à détailler.", 2.2);
  d.text(186, 168, "Répétition schématique des aciers.", 2.2);
}
export function wallPlans(
  m: RCWallModel,
  r: RCResult,
  meta: PlanMetadata,
): RCPlan[] {
  if (r.kind !== "rc-wall" || !r.reinforcement)
    throw Error("Calcul de voile actualisé nécessaire pour établir le plan.");
  const all = wallPlanRectangles(m),
    g = m.geometry;
  const result: RCPlan[] = g.stiffeners?.length
    ? [
        wallTopPlan(m, r, meta, {
          rects: all,
          boundary: wallPlanBoundary(all),
          steel: wallPlanReinforcement(all, r, m.detailing.cnom_mm / 1000),
        }),
      ]
    : [];
  for (let i = -1; i < (g.stiffeners?.length ?? 0); i++) {
    const st = i < 0 ? undefined : g.stiffeners![i],
      id = st ? `R${i + 1}` : "V";
    const d = drawing(
      st
        ? `Raidisseur ${id} — plan de ferraillage`
        : "Voile — plan de ferraillage",
      `BA-V${String(i + 2).padStart(2, "0")}`,
      "voir les vues",
      meta,
    );
    const e = elevation(d, m, r, st?.length_m ?? g.length_m, id);
    const a = section(
      d,
      m,
      r,
      i,
      st
        ? [{ x: 0, y: -st.thickness_m / 2, w: st.length_m, h: st.thickness_m }]
        : all,
    );
    notesAndDetail(d, m, r, id, st?.thickness_m ?? g.thickness_m);
    d.plan.scale = `élévation 1:${e} · A–A 1:${a}`;
    for (const item of d.plan.items)
      if (item.kind === "text" && item.text.startsWith("A4 paysage"))
        item.text = `A4 paysage · 1:${e} / 1:${a}`;
    if (st)
      d.text(
        15,
        124,
        `Début x = ${f(st.position_m)} m sur le voile ; longueur participante ; jonction physique à détailler.`,
        2.1,
      );
    result.push(d.plan);
  }
  result.push(transversePlan(wallTransverseDetail(m, r), meta));
  return result;
}

export function wallTransverseDetail(
  m: RCWallModel,
  r: RCResult,
): TransverseDetail {
  const s = r.reinforcement;
  return {
    phi: s.linkPhi_mm ?? m.detailing.linkPhi_mm,
    verticalPhi: s.phi_mm,
    horizontalPhi: s.horizontalPhi_mm,
    required: s.linksRequired,
    dense:
      s.As_total_cm2_m >
      0.02 * (s.thickness_min_m ?? m.geometry.thickness_m) * 1e4,
    thickness: s.thickness_min_m ?? m.geometry.thickness_m,
    cover: m.detailing.cnom_mm,
    verticalSpacing: s.spacing_cm / 100,
    horizontalSpacing: s.horizontalSpacing_cm / 100,
    fck: m.materials.fck,
    fyk: m.materials.fyk,
  };
}
export function wallPlanAuxiliary(
  d: D,
  m: RCWallModel,
  r: RCResult,
  rects: Rect[],
  p: (xy: number[]) => [number, number],
  ratio: number,
) {
  const spec = wallTransverseDetail(m, r),
    rule = transverseRules(spec),
    s = r.reinforcement;
  const c = (m.detailing.cnom_mm + (s.linkOffset_mm ?? 0)) / 1000;
  rects.forEach((rect, i) => {
    const along = i === 0,
      length = along ? rect.w : rect.h,
      thickness = along ? rect.h : rect.w;
    const to = (a: number, b: number) =>
      p(along ? [rect.x + a, rect.y + b] : [rect.x + b, rect.y + a]);
    const a = c + s.phi_mm / 1000 + s.horizontalPhi_mm / 2000;
    const width = (Math.max(0.01, thickness - 2 * a) * 1000) / ratio;
    for (const end of [false, true]) {
      const endAxis = c + s.horizontalPhi_mm / 2000;
      const at = to(end ? length - endAxis : endAxis, thickness / 2);
      const q = to(
        (end ? length - endAxis : endAxis) + (end ? -0.1 : 0.1),
        thickness / 2,
      );
      const angle = Math.atan2(q[1] - at[1], q[0] - at[0]);
      drawU(
        d,
        at[0],
        at[1],
        width,
        (Math.min(rule.returnLength, Math.max(0.01, length - 2 * c)) * 1000) /
          ratio,
        angle,
        !rule.fitting || rule.returnLength > length - 2 * c,
      );
    }
    if (spec.required)
      for (const pos of sampled(
        wallTiePositions(
          length,
          c + s.phi_mm / 2000,
          s.spacing_cm / 100,
          rule.sx,
        ),
        90,
      )) {
        const at = to(pos, thickness / 2),
          q = to(pos + 0.1, thickness / 2);
        drawPin(
          d,
          at[0],
          at[1],
          ((thickness - 2 * c) * 1000) / ratio,
          Math.atan2(q[1] - at[1], q[0] - at[0]),
        );
      }
    for (const pos of sampled(
      wallBarPositions(length, c + s.phi_mm / 2000, s.spacing_cm / 100),
      24,
    )) {
      const at = to(pos, a);
      drawTieWire(d, at[0], at[1]);
    }
    if (spec.dense) {
      const a0 = to(c, c),
        b0 = to(length - c, thickness - c);
      d.line([a0, to(length - c, c), b0, to(c, thickness - c), a0], "STIRRUPS");
    }
    if (i > 0) {
      const joint = p([rect.x + rect.w / 2, 0]);
      d.line(
        [
          [joint[0] - 2, joint[1] - 2],
          [joint[0], joint[1] + 2],
          [joint[0] + 2, joint[1] - 2],
        ],
        "STIRRUPS",
        true,
      );
    }
  });
}
