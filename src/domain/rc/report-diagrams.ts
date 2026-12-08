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
export function beamReportDiagrams(r: RCResult): ReportBlock[] {
  const lengths: number[] = r.effective_lengths_m,
    total = lengths.reduce((a, b) => a + b, 0);
  const families = [
    {
      label: "Enveloppe des moments ELU · kN·m",
      field: "M",
      color: "#b02b37",
      cases: r.cases,
    },
    {
      label: "Enveloppe des efforts tranchants ELU · kN",
      field: "V",
      color: "#2b6ca3",
      cases: r.cases,
    },
    {
      label: "Enveloppe des moments ELS caractéristique · kN·m",
      field: "M",
      color: "#377e62",
      cases: r.service_cases,
    },
  ];
  return families.map(({ label, field, color, cases }) => {
    const spans = lengths.map((L, i) =>
      Array.from({ length: 81 }, (_, j) => {
        const x = (L * j) / 80;
        const vals = cases.map((c: any) =>
          field === "M"
            ? (c.q[i] * x * (L - x)) / 2 +
              c.moments[i] +
              ((c.moments[i + 1] - c.moments[i]) * x) / L
            : c.q[i] * (L / 2 - x) + (c.moments[i + 1] - c.moments[i]) / L,
        );
        return { x, hi: Math.max(...vals), lo: Math.min(...vals) };
      }),
    );
    const max = Math.max(0, ...spans.flatMap((s) => s.map((p) => p.hi))),
      min = Math.min(0, ...spans.flatMap((s) => s.map((p) => p.lo))),
      amp = Math.max(Math.abs(max), Math.abs(min), 1);
    let body = `<rect width="700" height="240" fill="#fff"/><text x="32" y="23" font-size="13" fill="#26354e">${esc(label)}</text><text x="32" y="44" font-size="10" fill="#56637a">Max = ${esc(reportNumber(max))} · Min = ${esc(reportNumber(min))} · positif vers le haut</text><line x1="35" y1="140" x2="665" y2="140" stroke="#7b8797" stroke-width="1"/>`;
    let offset = 0;
    spans.forEach((points, i) => {
      for (const key of ["hi", "lo"] as const) {
        const coords = points
          .map(
            (p) =>
              `${(35 + ((offset + p.x) / total) * 630).toFixed(2)},${(140 - (p[key] / amp) * 75).toFixed(2)}`,
          )
          .join(" ");
        body += `<polyline points="${coords}" fill="none" stroke="${color}" stroke-width="1.6"/>`;
      }
      const x = 35 + (offset / total) * 630;
      body += `<line x1="${x.toFixed(2)}" y1="59" x2="${x.toFixed(2)}" y2="220" stroke="#d6dce6" stroke-width="0.6"/><text x="${(35 + ((offset + lengths[i] / 2) / total) * 630).toFixed(2)}" y="237" text-anchor="middle" font-size="10" fill="#26354e">Travée ${i + 1} · ${esc(reportNumber(lengths[i]))} m</text>`;
      offset += lengths[i];
    });
    return {
      kind: "svg",
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 248">${body}</svg>`,
    };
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
    `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" font-size="${size}" fill="#26354e">${esc(value)}</text>`;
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
      if (r.permanent_kN_m[i] + r.variable_kN_m[i] > 0)
        for (let j = 1; j <= 5; j++) {
          const x = a + ((b - a) * j) / 6;
          body +=
            line(x, 66, x, 99, "#b02b37") +
            line(x - 3, 93, x, 99, "#b02b37") +
            line(x + 3, 93, x, 99, "#b02b37");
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
