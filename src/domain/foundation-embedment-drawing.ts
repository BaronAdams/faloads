import { soilIntervals, type SoilLayer } from "./foundation-soil";
import { num, type Foundation } from "./foundation";

export type SoilFooting = Pick<Foundation, "B" | "b" | "h">;

/** The close-up and the complete borehole have separate, explicitly labelled depth scales. */
export function foundationEmbedmentSvg(
  layers: SoilLayer[],
  embedment: number,
  footing: SoilFooting,
) {
  const rows = soilIntervals(layers),
    depth = rows.at(-1)?.bottom ?? 0;
  if (!depth) return "";
  const D = Math.max(0, embedment),
    h = Math.max(0, footing.h);
  const height = Math.max(280, 68 + rows.length * 19);
  const plotTop = 55,
    plotHeight = height - 106;
  const end = D + Math.max(0.6, h),
    start = Math.min(0, D - h) - 0.25;
  const at = (z: number) =>
    plotTop + ((z - start) / (end - start)) * plotHeight;
  const fullDepth = Math.max(depth, D),
    fullAt = (z: number) => plotTop + (z / fullDepth) * plotHeight;
  const epsilon = 1e-9 * Math.max(1, D, depth);
  // A base exactly on an interface bears on the layer below, never on the layer above.
  const bearing = rows.find(
    (r) => D >= r.top - epsilon && D < r.bottom - epsilon,
  );
  const escape = (s: string) =>
    s.replace(/[<>&]/g, (c) =>
      c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&amp;",
    );
  const text = (x: number, y: number, value: string, bold = false) =>
    `<text x="${x}" y="${y}" fill="#172033" font-size="11"${bold ? ' font-weight="bold"' : ""}>${escape(value)}</text>`;
  const short = (s: string, limit: number) =>
    s.length > limit ? s.slice(0, limit - 1) + "…" : s;
  const stemWidth = Math.min(
    140,
    Math.max(2, (140 * footing.b) / Math.max(0.01, footing.B)),
  );
  const surface = at(0),
    base = at(D),
    slabTop = at(D - h);
  const stemTop = at(Math.min(-0.12, D - h - 0.12));
  const assise = bearing
    ? `Couche d’assise : ${bearing.number} · ${short(bearing.name || "Couche " + bearing.number, 62)}`
    : "Couche d’assise non identifiée : terrain sous la base non renseigné.";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="${height}" viewBox="0 0 560 ${height}" font-family="Arial">
    <title>Semelle enfouie à D = ${num(D)} m. ${escape(assise)}</title>
    <rect width="560" height="${height}" fill="#fff"/>
    ${text(12, 17, "Implantation de la semelle et stratigraphie du terrain", true)}
    ${text(34, 37, "Coupe rapprochée", true)}
    ${text(266, 37, "Profil complet du terrain", true)}
    ${rows
      .filter((r) => r.top < end)
      .map(
        (r) =>
          `<rect x="34" y="${at(r.top)}" width="200" height="${at(Math.min(r.bottom, end)) - at(r.top)}" fill="${r.color}" stroke="#354154" stroke-width=".6"/>`,
      )
      .join("")}
    <line x1="29" x2="239" y1="${surface}" y2="${surface}" stroke="#172033" stroke-width="1.2"/>
    ${text(36, surface - 5, "0 m")}
    <rect id="soil-support" x="${134 - stemWidth / 2}" y="${stemTop}" width="${stemWidth}" height="${slabTop - stemTop}" fill="#e6eaf0" stroke="#172033" stroke-width="1.1"/>
    <rect id="soil-footing" x="64" y="${slabTop}" width="140" height="${base - slabTop}" fill="#d7dee8" stroke="#172033" stroke-width="1.3"/>
    <line id="soil-base-level" x1="29" x2="239" y1="${base}" y2="${base}" stroke="#2459a0" stroke-width="1.2" stroke-dasharray="5 3"/>
    <path d="M22 ${surface}V${base} M18 ${surface}H26 M18 ${base}H26" fill="none" stroke="#172033" stroke-width=".8"/>
    <text x="13" y="${(surface + base) / 2}" transform="rotate(-90 13 ${(surface + base) / 2})" text-anchor="middle" fill="#172033" font-size="11">D = ${num(D)} m</text>
    <rect x="266" y="${plotTop}" width="18" height="${plotHeight}" fill="#fff" stroke="#354154" stroke-width=".6"/>
    ${rows.map((r) => `<rect x="266" y="${fullAt(r.top)}" width="18" height="${fullAt(r.bottom) - fullAt(r.top)}" fill="${r.color}" stroke="#354154" stroke-width=".6"/>`).join("")}
    <line x1="260" x2="291" y1="${fullAt(D)}" y2="${fullAt(D)}" stroke="#2459a0" stroke-width="1.2" stroke-dasharray="4 2"/>
    ${text(251, fullAt(D) + 4, "D")}
    ${rows
      .map((r, i) => {
        const y = 68 + i * 19;
        return (
          `<rect x="299" y="${y - 9}" width="10" height="10" fill="${r.color}" stroke="#354154" stroke-width=".5"/>` +
          text(
            316,
            y,
            `${num(r.top)}–${num(r.bottom)} m · ${short(r.name || "Couche " + r.number, 28)}`,
          )
        );
      })
      .join("")}
    ${text(34, height - 36, `Détail : 0 à ${num(end)} m`)}
    ${text(266, height - 36, `Profil renseigné : 0 à ${num(depth)} m`)}
    ${text(12, height - 20, assise, true)}
    ${text(12, height - 5, `B = ${num(footing.B)} m · h = ${num(h)} m · largeurs schématiques ; profondeurs à l’échelle de chaque coupe.`)}
  </svg>`;
}
