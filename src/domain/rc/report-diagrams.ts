import type { RCResult } from "@/lib/rc-engine";
import type { ReportBlock } from "../report";
import { reportNumber } from "../report-format";
const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
export type EnvelopeStation = { x: number; hi: number; lo: number };
/** Keep exact case extrema and zeroes alongside the plotting mesh. */
export function envelopeStations(
  L: number,
  i: number,
  cases: any[],
  field: "M" | "V",
): EnvelopeStation[] {
  const xs = new Set(Array.from({ length: 81 }, (_, j) => (L * j) / 80));
  const add = (x: number) => {
    if (Number.isFinite(x) && x > 0 && x < L) xs.add(x);
  };
  for (const c of cases) {
    const q = c.q[i],
      a = c.moments[i],
      b = c.moments[i + 1],
      B = (q * L) / 2 + (b - a) / L;
    if (Math.abs(q) > 1e-12) {
      add(B / q);
      const discriminant = B * B + 2 * q * a;
      if (discriminant >= 0) {
        add((B - Math.sqrt(discriminant)) / q);
        add((B + Math.sqrt(discriminant)) / q);
      }
    } else if (Math.abs(B) > 1e-12) add(-a / B);
  }
  return [...xs]
    .sort((a, b) => a - b)
    .map((x) => {
      const values = cases.map((c) =>
        field === "M"
          ? (c.q[i] * x * (L - x)) / 2 +
            c.moments[i] +
            ((c.moments[i + 1] - c.moments[i]) * x) / L
          : c.q[i] * (L / 2 - x) + (c.moments[i + 1] - c.moments[i]) / L,
      );
      return { x, hi: Math.max(...values), lo: Math.min(...values) };
    });
}
export function strategicStations(data: EnvelopeStation[]): EnvelopeStation[] {
  const selected = new Set([0, data.length - 1]);
  for (const key of ["hi", "lo"] as const) {
    selected.add(
      data.reduce((best, p, j) => (p[key] > data[best][key] ? j : best), 0),
    );
    selected.add(
      data.reduce((best, p, j) => (p[key] < data[best][key] ? j : best), 0),
    );
  }
  return [...selected].sort((a, b) => a - b).map((i) => data[i]);
}

export function beamReportDiagrams(r: RCResult): ReportBlock[] {
  const lengths: number[] = r.effective_lengths_m,
    total = lengths.reduce((a, b) => a + b, 0);
  const families: [string, "M" | "V", string, any[]][] = [
    ["Enveloppe des moments ELU", "M", "#b02b37", r.cases],
    ["Enveloppe des efforts tranchants ELU", "V", "#2b6ca3", r.cases],
    [
      "Enveloppe des moments ELS caractéristique",
      "M",
      "#377e62",
      r.service_cases,
    ],
  ];
  return families.flatMap(([label, field, color, cases]) => {
    const spans = lengths.map((L, i) => envelopeStations(L, i, cases, field));
    const max = Math.max(0, ...spans.flatMap((s) => s.map((p) => p.hi))),
      min = Math.min(0, ...spans.flatMap((s) => s.map((p) => p.lo))),
      amp = Math.max(Math.abs(max), Math.abs(min), 1);
    const left = 63,
      right = 663,
      baseline = 164,
      scale = 78 / amp;
    const sy = (value: number) => baseline - value * scale;
    const line = (
      x: number,
      y: number,
      X: number,
      Y: number,
      stroke: string,
      width = 0.8,
      dash = false,
    ) =>
      `<line x1="${x.toFixed(2)}" y1="${y.toFixed(2)}" x2="${X.toFixed(2)}" y2="${Y.toFixed(2)}" stroke="${stroke}" stroke-width="${width}"${dash ? ' stroke-dasharray="3 3"' : ""}/>`;
    const txt = (
      x: number,
      y: number,
      text: string,
      size = 10,
      anchor = "middle",
      _ink = "#000000",
    ) =>
      `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${size}" text-anchor="${anchor}" fill="#000000">${esc(text)}</text>`;
    const unit = field === "M" ? "kN·m" : "kN",
      symbol = field === "M" ? "M" : "V";
    let body =
      txt(18, 20, `${label} · ${unit}`, 13, "start") +
      txt(
        18,
        40,
        "Trait plein : max · pointillé : min · valeurs signées aux appuis et extrêmes",
        10,
        "start",
        "#56637a",
      );
    for (const ordinate of [-amp, -amp / 2, 0, amp / 2, amp]) {
      body +=
        line(left, sy(ordinate), right, sy(ordinate), "#e3e8ee", 0.6) +
        txt(
          left - 8,
          sy(ordinate) + 3,
          reportNumber(ordinate),
          9,
          "end",
          "#56637a",
        );
    }
    const candidates: {
      x: number;
      y: number;
      value: number;
      station: number;
      span: number;
      point: string;
    }[] = [];
    const rows: string[][] = [];
    let offset = 0;
    spans.forEach((points, i) => {
      const sx = (x: number) => left + ((offset + x) / total) * (right - left);
      for (const [key, positive] of [
        ["hi", true],
        ["lo", false],
      ] as const) {
        const coords = points.map(
          (p) =>
            `${sx(p.x).toFixed(2)},${sy(positive ? Math.max(0, p[key]) : Math.min(0, p[key])).toFixed(2)}`,
        );
        body += `<polygon data-diagram-fill="${key}" points="${sx(0).toFixed(2)},${baseline} ${coords.join(" ")} ${sx(lengths[i]).toFixed(2)},${baseline}" fill="${color}" fill-opacity="0.14" stroke="none"/>`;
        body += `<polyline points="${points.map((p) => `${sx(p.x).toFixed(2)},${sy(p[key]).toFixed(2)}`).join(" ")}" fill="none" stroke="${color}" stroke-width="1.5"${key === "lo" ? ' stroke-dasharray="4 3"' : ""}/>`;
      }
      const critical = strategicStations(points);
      critical.forEach((p) => {
        const point =
          p.x < 1e-8
            ? `A${i + 1} → T${i + 1}`
            : Math.abs(p.x - lengths[i]) < 1e-8
              ? `T${i + 1} → A${i + 2}`
              : `Extrême T${i + 1}`;
        rows.push([
          point,
          reportNumber(offset + p.x),
          reportNumber(p.hi),
          reportNumber(p.lo),
        ]);
        for (const value of [p.hi, p.lo])
          candidates.push({
            x: sx(p.x),
            y: sy(value),
            value,
            station: offset + p.x,
            span: i + 1,
            point,
          });
      });
      body += line(sx(0), 72, sx(0), 254, "#d6dce6", 0.6, true);
      body += `<path d="M${sx(0).toFixed(2)},${baseline}l-4,7h8Z" fill="#fff" stroke="#56637a" stroke-width="0.8"/>`;
      body += txt(
        (sx(0) + sx(lengths[i])) / 2,
        269,
        `T${i + 1} · ${reportNumber(lengths[i])} m`,
        10,
      );
      body += txt(
        sx(0),
        baseline + 19,
        reportNumber(offset),
        9,
        "middle",
        "#56637a",
      );
      offset += lengths[i];
    });
    body +=
      `<path d="M${right},${baseline}l-4,7h8Z" fill="#fff" stroke="#56637a" stroke-width="0.8"/>` +
      txt(right, baseline + 19, reportNumber(total), 9);
    body +=
      line(left, baseline, right + 12, baseline, "#26354e", 1.2) +
      line(left, 257, left, 64, "#26354e", 1.2);
    body +=
      `<path d="M${right + 12},${baseline}l-6,-3v6Z M${left},64l-3,6h6Z" fill="#000000"/>` +
      txt(right + 10, baseline + 34, "x (m)", 10) +
      txt(left + 7, 65, `${symbol} (${unit})`, 10, "start");
    // Reuse a single label at equal moments; preserve unequal shear limits on
    // either side of an internal support and place them with leaders.
    const unique = candidates
      .filter(
        (p, j) =>
          candidates.findIndex(
            (q) =>
              Math.abs(q.station - p.station) < 1e-7 &&
              Math.abs(q.value - p.value) < 1e-7,
          ) === j,
      )
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
    // Keep values clear of the abscissa ticks and the x-axis label as well as
    // other values. In particular, negative shear at the final support must
    // not overlap “x (m)”.
    let station = 0;
    const occupied: { x: number; y: number; w: number; h: number }[] = [
      { x: right - 10, y: baseline + 24, w: 38, h: 15 },
      ...[0, ...lengths].map((L) => {
        station += L;
        const label = reportNumber(station),
          width = label.length * 5.5 + 6;
        return {
          x: left + (station / total) * (right - left) - width / 2,
          y: baseline + 10,
          w: width,
          h: 14,
        };
      }),
    ];
    const overflow: string[] = [];
    unique.forEach((p) => {
      const label = reportNumber(p.value),
        width = label.length * 5.5 + 6;
      let placed = false;
      for (const dy of p.value >= 0
        ? [-12, -25, 15, -38, 28]
        : [15, 28, -12, 41, -25]) {
        for (const dx of [0, 24, -24, 48, -48]) {
          const x = Math.max(
              left + width / 2,
              Math.min(right - width / 2, p.x + dx),
            ),
            y = p.y + dy,
            box = { x: x - width / 2, y: y - 9, w: width, h: 13 };
          if (
            y < 73 ||
            y > 249 ||
            occupied.some(
              (b) =>
                box.x < b.x + b.w + 3 &&
                box.x + box.w + 3 > b.x &&
                box.y < b.y + b.h + 3 &&
                box.y + box.h + 3 > b.y,
            )
          )
            continue;
          occupied.push(box);
          body +=
            line(p.x, p.y, x, y - 3, color, 0.6) +
            txt(x, y, label, 9, "middle", color);
          placed = true;
          break;
        }
        if (placed) break;
      }
      body += `<circle data-critical-value="${p.value}" cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="2" fill="${color}"/>`;
      if (!placed)
        overflow.push(
          `${p.point} · x=${reportNumber(p.station)} m : ${label} ${unit}`,
        );
    });
    overflow.forEach((value, i) => {
      body += txt(
        18 + (i % 2) * 345,
        293 + Math.floor(i / 2) * 15,
        value,
        9,
        "start",
        color,
      );
    });
    const height = overflow.length
      ? 310 + Math.ceil(overflow.length / 2) * 15
      : 285;
    return [
      {
        kind: "svg",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 ${height}"><rect width="700" height="${height}" fill="#fff"/>${body}</svg>`,
      },
      {
        kind: "table",
        headers: [
          "Point / côté d’appui",
          "x structure (m)",
          `${symbol} max (${unit})`,
          `${symbol} min (${unit})`,
        ],
        rows,
      },
    ] as ReportBlock[];
  });
}

export function structuralReportSketch(
  m: import("./model").RCModel,
  r: RCResult,
): string {
  const line = (
    x: number,
    y: number,
    X: number,
    Y: number,
    color = "#26354e",
    width = 1.3,
  ) =>
    `<line x1="${x.toFixed(2)}" y1="${y.toFixed(2)}" x2="${X.toFixed(2)}" y2="${Y.toFixed(2)}" stroke="${color}" stroke-width="${width}"/>`;
  const text = (x: number, y: number, value: string, size = 11) =>
    `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" font-size="${size}" fill="#000000">${esc(value)}</text>`;
  let body = `<rect width="700" height="225" fill="#fff"/>`;
  if (m.kind === "rc-beam") {
    const L: number[] = r.effective_lengths_m,
      total = L.reduce((a, b) => a + b, 0);
    let offset = 0;
    body +=
      text(
        350,
        24,
        "Schéma mécanique · portées efficaces · charges caractéristiques",
        13,
      ) + line(40, 108, 660, 108, "#26354e", 3);
    const positions = [
      40,
      ...L.map((l) => {
        offset += l;
        return 40 + (offset / total) * 620;
      }),
    ];
    positions.forEach((x, i) => {
      const fixed =
        (i === 0 || i === L.length) && m.supports[i].condition === "fixed";
      if (fixed) {
        body += line(x, 90, x, 129, "#26354e", 3);
        for (let y = 91; y < 129; y += 7)
          body += line(x, y, x + (i === 0 ? -9 : 9), y + 5);
      } else
        body += `<path d="M${x.toFixed(2)},108l-8,15h16Z" fill="#f0f3f7" stroke="#26354e" stroke-width="1.2"/>`;
    });
    L.forEach((l, i) => {
      const a = positions[i],
        b = positions[i + 1];
      if (r.permanent_kN_m[i] + r.variable_kN_m[i] > 0) {
        const intervals = Math.max(2, Math.ceil((b - a) / 32));
        body +=
          `<g data-distributed-load="${i}">` +
          line(a, 66, b, 66, "#b02b37", 1.3);
        for (let j = 0; j <= intervals; j++) {
          const x = a + ((b - a) * j) / intervals;
          body +=
            line(x, 66, x, 99, "#b02b37") +
            line(x - 3, 93, x, 99, "#b02b37") +
            line(x + 3, 93, x, 99, "#b02b37");
        }
        body += "</g>";
      }
      body +=
        text((a + b) / 2, 159, `leff = ${reportNumber(l)} m`, 10) +
        text((a + b) / 2, 179, m.spans[i].name, 10);
    });
    body += text(
      350,
      212,
      "Les appuis internes transmettent les moments par continuité de la poutre.",
      10,
    );
  } else {
    const circle = m.section.type === "circ",
      B = circle ? m.section.a_cm : m.section.b_cm,
      H = circle ? B : m.section.h_cm;
    const k = 95 / Math.max(B, H),
      w = B * k,
      h = H * k;
    body += text(350, 23, "Implantation et section géométrique du poteau", 13);
    body += `<rect x="157" y="55" width="16" height="110" fill="#edf0f5" stroke="#26354e"/>`;
    body +=
      line(165, 34, 165, 50, "#b02b37", 1.5) +
      line(162, 44, 165, 50, "#b02b37") +
      line(168, 44, 165, 50, "#b02b37");
    body += text(105, 113, `L = ${reportNumber(m.geometry.l_m)} m`, 11);
    const ends = m.geometry.end_conditions.split("_");
    const symbol = (y: number, kind: string, bottom: boolean) => {
      if (kind === "encastre") {
        let s = line(145, y, 185, y, "#26354e", 3);
        for (let x = 145; x < 185; x += 6)
          s += line(x, y, x - 4, y + (bottom ? 7 : -7));
        return s;
      }
      if (kind === "articule")
        return `<circle cx="165" cy="${y}" r="4" fill="#fff" stroke="#26354e"/>`;
      return "";
    };
    if (m.geometry.effective === "end")
      body += symbol(165, ends[0], true) + symbol(55, ends[1], false);
    body += circle
      ? `<circle cx="480" cy="110" r="${(w / 2).toFixed(2)}" fill="#edf0f5" stroke="#26354e"/>`
      : `<rect x="${(480 - w / 2).toFixed(2)}" y="${(110 - h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="#edf0f5" stroke="#26354e"/>`;
    body += text(
      480,
      181,
      circle
        ? `D = ${reportNumber(B / 100)} m`
        : `b = ${reportNumber(B / 100)} m · h = ${reportNumber(H / 100)} m`,
    );
    body += text(
      350,
      215,
      m.geometry.effective === "end"
        ? "Liaisons idéalisées : pied / tête selon le modèle déclaré."
        : "Longueurs de flambement renseignées ou issues du cadre ; voir le tableau par plan.",
      10,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 225">${body}</svg>`;
}
