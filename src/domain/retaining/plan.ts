import {
  drawU,
  drawPin,
  drawTieWire,
  transverseRules,
  transversePlan,
  type TransverseDetail,
} from "../rc/transverse-details";
import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import { drawing } from "../rc/plans";
import { reportNumber as f } from "../report-format";
/** Reinforcement study sheet: coordinated section, two elevations, foundation plan
 * and marked layers. Full-height envelope bars avoid unverified bar cut-offs. */
export function retainingReinforcementPlan(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
) {
  const g = m.geometry,
    B = r.geo.width,
    sections = r.reinforcement.sections as any[],
    stem = sections.filter((s) => s.label.startsWith("Voile ·"));
  const largest = (items: any[], key: string) =>
    items.reduce((a, b) => (a[key].area_mm2 >= b[key].area_mm2 ? a : b));
  const primary = largest(stem, "main"),
    opposite = largest(stem, "opposite"),
    horizontal = largest(stem, "secondary"),
    toe = sections.find((s) => s.label === "Patin"),
    heel = sections.find((s) => s.label === "Talon");
  const barsMax = (items: any[]) =>
    items.reduce((a, b) => (a.area_mm2 >= b.area_mm2 ? a : b));
  function foundationFace(name: string, upper: boolean) {
    const records = sections.filter((s) => s.label.startsWith(name));
    if (!records.length) return undefined;
    return barsMax(
      records.map((s) => {
        const normalUpper = name === "Talon",
          inverted = s.label.includes("inversion");
        return (upper === normalUpper) !== inverted ? s.main : s.opposite;
      }),
    );
  }
  const toeUpper = foundationFace("Patin", true),
    toeLower = foundationFace("Patin", false),
    heelUpper = foundationFace("Talon", true),
    heelLower = foundationFace("Talon", false);
  const p = drawing(
    "Mur de soutènement · plan de ferraillage de principe",
    "MS-01",
    "Vues proportionnelles",
    { project, author, date: new Date(date).toLocaleDateString("fr-FR") },
  );
  const line = p.line,
    text = p.text;
  const mark = (id: string, xx: number, yy: number, tx: number, ty: number) => {
    line(
      [
        [xx, yy],
        [tx - 3, ty],
        [tx, ty],
      ],
      "DIMENSIONS",
    );
    p.circle(tx + 2.5, ty, 2.5, "DIMENSIONS");
    text(tx + 2.5, ty + 1, id, 2.2, undefined, "center");
  };
  const verticalDim = (xx: number, y1: number, y2: number, label: string) => {
    line(
      [
        [xx, y1],
        [xx, y2],
      ],
      "DIMENSIONS",
    );
    line(
      [
        [xx - 2, y1],
        [xx + 2, y1],
      ],
      "DIMENSIONS",
    );
    line(
      [
        [xx - 2, y2],
        [xx + 2, y2],
      ],
      "DIMENSIONS",
    );
    text(xx - 3, (y1 + y2) / 2, label, 2.2, undefined, "right");
  };
  text(15, 30, "COUPE A–A · nappes et liaison voile–semelle", 2.7);
  const sc = Math.min(82 / B, 101 / (g.height + g.base)),
    x = (v: number) => 22 + v * sc,
    y = (v: number) => 140 - v * sc,
    back = g.toe + g.stem,
    c =
      (m.detailing.cover +
        Math.max(...sections.map((s) => s.links?.offset_mm ?? 0)) +
        m.detailing.phi / 2) /
      1000;
  line([
    [x(0), y(0)],
    [x(B), y(0)],
    [x(B), y(g.base)],
    [x(back), y(g.base)],
    [x(back), y(g.base + g.height)],
    [x(back - g.top), y(g.base + g.height)],
    [x(g.toe), y(g.base)],
    [x(0), y(g.base)],
    [x(0), y(0)],
  ]);
  line(
    [
      [x(back - c), y(g.base + c)],
      [x(back - c), y(g.base + g.height - c)],
    ],
    "STEEL",
  );
  line(
    [
      [x(g.toe + c), y(g.base + c)],
      [x(back - g.top + c), y(g.base + g.height - c)],
    ],
    "COMPRESSION",
  );
  // Horizontal bars are seen in section as points at their actual vertical pitch.
  const nh = Math.floor(
    (g.height - 2 * c) / (horizontal.secondary.spacing / 1000),
  );
  for (let i = 0; i <= nh; i++) {
    const z = g.base + c + (i * horizontal.secondary.spacing) / 1000;
    if (z > g.base + g.height - c) break;
    const thick =
      g.top + ((g.stem - g.top) * (g.height - (z - g.base))) / g.height;
    p.circle(x(back - c), y(z), 0.45, "STEEL");
    p.circle(x(back - thick + c), y(z), 0.45, "COMPRESSION");
  }
  const detail = retainingTransverseDetail(m, r),
    links = transverseRules(detail);
  drawU(
    p,
    x(back - g.top / 2),
    y(g.base + g.height - c),
    Math.max(0.01, g.top - 2 * c) * sc,
    Math.min(links.returnLength, g.height - 2 * c) * sc,
    Math.PI / 2,
  );
  if (detail.required)
    for (let z = g.base + c; z < g.base + g.height - c; z += links.sy) {
      const thick =
        g.top + ((g.stem - g.top) * (g.height - (z - g.base))) / g.height;
      drawPin(
        p,
        x(back - thick / 2),
        y(z),
        Math.max(0.01, thick - 2 * c) * sc,
        Math.PI / 2,
      );
    }
  if (toe && g.toe > 2 * c)
    line(
      [
        [x(c), y(c)],
        [x(g.toe), y(c)],
      ],
      "STEEL",
    );
  if (heel && g.heel > 2 * c)
    line(
      [
        [x(back), y(g.base - c)],
        [x(B - c), y(g.base - c)],
      ],
      "STEEL",
    );
  // Opposite foundation layer, dots of longitudinal distribution steel.
  line(
    [
      [x(c), y(c)],
      [x(B - c), y(c)],
    ],
    "COMPRESSION",
    true,
  );
  line(
    [
      [x(c), y(g.base - c)],
      [x(B - c), y(g.base - c)],
    ],
    "COMPRESSION",
    true,
  );
  for (let xx = c; xx < B - c; xx += 0.22) {
    p.circle(x(xx), y(g.base - c), 0.35, "STEEL");
    p.circle(x(xx), y(c), 0.35, "STEEL");
  }
  for (const [xx, sign] of [
    [c, 1],
    [B - c, -1],
  ] as const)
    drawU(
      p,
      x(xx),
      y(g.base / 2),
      Math.max(0.01, g.base - 2 * c) * sc,
      Math.min(links.returnLength, B - 2 * c) * sc,
      sign > 0 ? 0 : Math.PI,
    );
  if (g.type === "counterfort")
    line(
      [
        [x(back), y(g.base + g.height)],
        [x(B), y(g.base)],
      ],
      "CONCRETE",
      true,
    );
  mark("1", x(back - c), y(g.base + g.height * 0.72), 88, 57);
  mark("2", x(back - g.top + c), y(g.base + g.height * 0.88), 32, 44);
  if (toe) mark("3", x(g.toe * 0.5), y(c), 28, 146);
  if (heel) mark("4", x(back + g.heel * 0.65), y(g.base - c), 89, 118);
  if (toeUpper) mark("3a", x(g.toe * 0.5), y(g.base - c), 24, 122);
  if (heelLower) mark("4a", x(back + g.heel * 0.5), y(c), 95, 143);
  p.dim(x(0), x(B), 151, `B = ${f(B)} m`);
  verticalDim(16, y(g.base), y(g.base + g.height), `H ${f(g.height)} m`);
  text(19, 156, `c_nom = ${f(m.detailing.cover)} mm`, 2.3);
  text(19, 163, `Nœud A : l_bd ≥ ${f(primary.anchorage / 1000)} m`, 2.2);
  // Face elevations, each with an orthogonal reinforcement grid and its own mark.
  const module = Math.min(g.length, 3),
    faceScale = Math.min(72 / module, 50 / g.height);
  function elevation(xx: number, title: string, main: any, id: string) {
    const yy = 42,
      W = module * faceScale,
      H = g.height * faceScale;
    text(xx, 30, title, 2.6);
    p.rect(xx, yy, W, H);
    const vstep = (main.spacing / 1000) * faceScale,
      hstep = (horizontal.secondary.spacing / 1000) * faceScale;
    for (let xp = xx + c * faceScale; xp <= xx + W - c * faceScale; xp += vstep)
      line(
        [
          [xp, yy + c * faceScale],
          [xp, yy + H - c * faceScale],
        ],
        "STEEL",
      );
    for (let yp = yy + c * faceScale; yp <= yy + H - c * faceScale; yp += hstep)
      line(
        [
          [xx + c * faceScale, yp],
          [xx + W - c * faceScale, yp],
        ],
        "COMPRESSION",
      );
    if (detail.required)
      for (
        let xp = xx + c * faceScale;
        xp < xx + W - c * faceScale;
        xp += links.sx * faceScale
      )
        for (
          let yp = yy + c * faceScale;
          yp < yy + H - c * faceScale;
          yp += links.sy * faceScale
        )
          p.circle(xp, yp, 0.6, "STIRRUPS");
    for (
      let xp = xx + c * faceScale;
      xp < xx + W - c * faceScale;
      xp += Math.max(1, Math.floor(0.5 / (main.spacing / 1000))) * vstep
    )
      for (
        let yp = yy + c * faceScale;
        yp < yy + H - c * faceScale;
        yp +=
          Math.max(1, Math.floor(0.5 / (horizontal.secondary.spacing / 1000))) *
          hstep
      )
        drawTieWire(p, xp, yp);
    p.dim(xx, xx + W, yy + H + 7, `Module ${f(module)} m`);
    const mainX =
      xx +
      c * faceScale +
      Math.round((W * 0.55 - c * faceScale) / vstep) * vstep;
    mark(id, mainX, yy + H * 0.5, xx + W + 3, yy + H * 0.5);
    const hy =
      yy +
      c * faceScale +
      Math.floor((H * 0.7 - c * faceScale) / hstep) * hstep;
    mark("H", xx + W * 0.35, hy, xx - 10, hy);
    text(
      xx,
      yy + H + 13,
      `HA${main.phi} / ${f(main.spacing / 10)} cm · verticales`,
      2.2,
    );
  }
  elevation(123, "FACE B–B · côté remblai", primary.main, "1");
  elevation(208, "FACE C–C · côté aval", opposite.opposite, "2");
  function foundationPlan(xx: number, upper: boolean) {
    text(
      xx,
      115,
      upper ? "PLAN D–D · nappe supérieure" : "PLAN E–E · nappe inférieure",
      2.6,
    );
    const ps = Math.min(72 / g.length, 28 / B),
      px = (v: number) => xx + v * ps,
      py = (v: number) => 123 + v * ps;
    p.rect(px(0), py(0), g.length * ps, B * ps);
    p.rect(px(0), py(g.toe), g.length * ps, g.stem * ps);
    function grid(
      a: number,
      b: number,
      bars: any,
      distribution: any,
      layer: string,
    ) {
      if (!bars || b - a <= 2 * c) return;
      for (let z = c; z < g.length - c; z += bars.spacing / 1000)
        line(
          [
            [px(z), py(a + c)],
            [px(z), py(b - c)],
          ],
          layer,
        );
      for (let z = a + c; z < b - c; z += distribution.spacing / 1000)
        line(
          [
            [px(c), py(z)],
            [px(g.length - c), py(z)],
          ],
          "COMPRESSION",
        );
    }
    grid(
      0,
      g.toe,
      upper ? toeUpper : toeLower,
      toe?.secondary,
      upper ? "COMPRESSION" : "STEEL",
    );
    grid(
      back,
      B,
      upper ? heelUpper : heelLower,
      heel?.secondary,
      upper ? "STEEL" : "COMPRESSION",
    );
    if (g.type === "counterfort")
      for (let z = g.spacing / 2; z < g.length; z += g.spacing)
        p.rect(px(z - g.rib / 2), py(back), g.rib * ps, g.heel * ps);
    if (toe)
      mark(
        upper ? "3a" : "3",
        px(g.length * 0.35),
        py(g.toe * 0.5),
        xx - 8,
        126,
      );
    if (heel)
      mark(
        upper ? "4" : "4a",
        px(g.length * 0.65),
        py(back + g.heel * 0.55),
        xx + 72 + 2,
        139,
      );
    p.dim(px(0), px(g.length), py(B) + 5, `L = ${f(g.length)} m`);
  }
  foundationPlan(123, true);
  foundationPlan(208, false);
  if (toeUpper)
    text(
      12,
      165,
      `3a · Patin, nappe supérieure : HA${toeUpper.phi} / ${f(toeUpper.spacing / 10)} cm`,
      2.05,
    );
  if (heelLower)
    text(
      12,
      169.5,
      `4a · Talon, nappe inférieure : HA${heelLower.phi} / ${f(heelLower.spacing / 10)} cm`,
      2.05,
    );
  // Stable marks connect every view to the schedule. No catalogue welded mesh is assumed.
  const list = [
    ["1", "Voile, verticales remblai", primary.main],
    ["2", "Voile, verticales aval", opposite.opposite],
    ["H", "Voile, horizontales par face", horizontal.secondary],
    ...(toe ? [["3", "Patin, principales inférieures", toeLower]] : []),
    ...(heel ? [["4", "Talon, principales supérieures", heelUpper]] : []),
  ];
  list.forEach((v: any, i: number) =>
    text(
      i < 3 ? 123 : 210,
      162 + (i < 3 ? i : i - 3) * 4,
      `${v[0]} · ${v[1]} : HA${v[2].phi} / ${f(v[2].spacing / 10)} cm`,
      2.05,
    ),
  );
  text(
    123,
    176,
    "U : rives / tête · E : épingles · L : ligatures ; voir MS-02 pour les détails.",
    2.1,
  );
  // Perimeter frame/cartouche is shared with the other BA study sheets.
  return p.plan;
}

export function retainingTransverseDetail(
  m: RetainingModel,
  r: RCResult,
): TransverseDetail {
  const sections = (r.reinforcement.sections as any[]).filter((s) =>
    s.label.startsWith("Voile ·"),
  );
  return {
    phi: Math.max(...sections.map((s) => s.links?.phi_mm ?? 6)),
    verticalPhi: m.detailing.phi,
    horizontalPhi: m.detailing.phi,
    required: sections.some((s) => s.links?.required),
    dense: sections.some((s) => s.links?.dense),
    thickness: m.geometry.top,
    cover: m.detailing.cover,
    verticalSpacing: Math.min(...sections.map((s) => s.main.spacing)) / 1000,
    horizontalSpacing:
      Math.min(...sections.map((s) => s.secondary.spacing)) / 1000,
    fck: m.materials.fck,
    fyk: m.materials.fyk,
  };
}
export function retainingDetailPlan(
  m: RetainingModel,
  r: RCResult,
  project: string,
  author: string,
  date: string,
) {
  return transversePlan(
    retainingTransverseDetail(m, r),
    { project, author, date: new Date(date).toLocaleDateString("fr-FR") },
    "MS-02",
  );
}
