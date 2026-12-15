import type { WallStudyModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import { wallStiffeningSvg } from "./wall-stiffening-drawing";
const f = (n: number) => Number(n.toFixed(2));
/** Small project thumbnail / report drawing from geometry, never a stale screenshot. */
export function wallStudySvg(m: WallStudyModel, r?: RCResult) {
  if (m.kind === "rc-wall" && m.geometry.stiffeners?.length) {
    const svg = wallStiffeningSvg(m.geometry);
    if (!r) return svg;
    const s = r.reinforcement;
    return svg
      .replace('height="300"', 'height="350"')
      .replace("0 0 480 300", "0 0 480 350")
      .replace(
        "</svg>",
        `<text x="240" y="318" text-anchor="middle" font-family="Arial" font-size="11">Nappes uniformes : HA${s.phi_mm} / ${f(s.spacing_cm)} cm, deux faces</text><text x="240" y="336" text-anchor="middle" font-family="Arial" font-size="10">Schéma de principe ; jonctions et ancrages à justifier.</text></svg>`,
      );
  }
  const wall = m.kind === "rc-wall",
    s = r?.reinforcement;
  let body = "";
  const line = (
    x: number,
    y: number,
    X: number,
    Y: number,
    color = "#171717",
  ) =>
    `<path d="M${f(x)} ${f(y)}L${f(X)} ${f(Y)}" fill="none" stroke="${color}" stroke-width="1.2"/>`;
  const text = (x: number, y: number, t: string) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" fill="#111">${t}</text>`;
  if (wall) {
    const scale = Math.min(
        290 / m.geometry.length_m,
        160 / m.geometry.height_m,
      ),
      w = m.geometry.length_m * scale,
      h = m.geometry.height_m * scale,
      x = (480 - w) / 2,
      y = 45;
    body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#eff2f6" stroke="#111"/>`;
    const nv = Math.min(
        30,
        Math.ceil((m.geometry.length_m * 100) / (s?.spacing_cm ?? 20)),
      ),
      nh = Math.min(
        24,
        Math.ceil(
          (m.geometry.height_m * 100) / (s?.horizontalSpacing_cm ?? 20),
        ),
      );
    for (let i = 0; i <= nv; i++)
      body += line(
        x + 7 + ((w - 14) * i) / nv,
        y + 7,
        x + 7 + ((w - 14) * i) / nv,
        y + h - 7,
        "#ca3038",
      );
    for (let i = 0; i <= nh; i++)
      body += line(
        x + 7,
        y + 7 + ((h - 14) * i) / nh,
        x + w - 7,
        y + 7 + ((h - 14) * i) / nh,
        "#2267c5",
      );
    body +=
      line(x, y + h + 20, x + w, y + h + 20) +
      text(
        240,
        y + h + 37,
        `L = ${f(m.geometry.length_m)} m ; t = ${f(m.geometry.thickness_m)} m`,
      );
    body += text(
      240,
      25,
      `Voile plein ; H = ${f(m.geometry.height_m)} m ; N = ${f(m.loads.NEd_kN)} kN`,
    );
    const t = m.geometry.thickness_m,
      cutScale = Math.min(60 / 0.5, 60 / t),
      cw = 0.5 * cutScale,
      ch = t * cutScale,
      cy = 110,
      axis = ((m.detailing.cnom_mm + (s?.phi_mm ?? 8) / 2) / 1000) * cutScale;
    body += `<rect x="405" y="${cy}" width="${cw}" height="${ch}" fill="#eff2f6" stroke="#111"/>`;
    for (const yy of [cy + axis, cy + ch - axis])
      for (const xx of [415, 435, 455])
        body += `<circle cx="${Math.min(405 + cw - 3, xx)}" cy="${yy}" r="1.8" fill="#ca3038"/>`;
    body +=
      text(435, 95, "Coupe A/B") +
      text(240, 260, "Faces A et B : deux nappes identiques");
    body += text(
      240,
      280,
      s
        ? `Verticales HA${s.phi_mm}/${f(s.spacing_cm)} cm ; horizontales HA${s.horizontalPhi_mm}/${f(s.horizontalSpacing_cm)} cm, par face`
        : "Nappes indicatives ; dimensionnement à lancer",
    );
  } else {
    body += `<rect x="50" y="70" width="380" height="60" fill="#eff2f6" stroke="#111"/>`;
    body +=
      line(55, 80, 425, 80, "#ca3038") + line(55, 120, 425, 120, "#ca3038");
    for (let x = 65; x < 430; x += 30) body += line(x, 75, x, 125);
    body +=
      text(240, 45, `Chaînage ; L = ${f(m.geometry.length_m)} m`) +
      text(240, 154, `Section ${f(m.geometry.b_m)} × ${f(m.geometry.h_m)} m`);
    const scale = 76 / Math.max(m.geometry.b_m, m.geometry.h_m),
      w = m.geometry.b_m * scale,
      h = m.geometry.h_m * scale,
      x = 240 - w / 2,
      y = 177,
      offset =
        ((m.detailing.cnom_mm + m.detailing.linkPhi_mm / 2) / 1000) * scale,
      axis =
        ((m.detailing.cnom_mm + m.detailing.linkPhi_mm + (s?.phi_mm ?? 8) / 2) /
          1000) *
        scale;
    body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#eff2f6" stroke="#111"/><rect x="${x + offset}" y="${y + offset}" width="${w - 2 * offset}" height="${h - 2 * offset}" fill="none" stroke="#111"/>`;
    const n = s?.n ?? 4,
      per = n / 2;
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < per; i++) {
        const xx =
          per === 1 ? 240 : x + axis + ((w - 2 * axis) * i) / (per - 1);
        body += `<circle cx="${xx}" cy="${y + axis + (h - 2 * axis) * row}" r="3" fill="#ca3038"/>`;
      }
    body += text(
      240,
      280,
      s
        ? `${s.n} HA${s.phi_mm} ; As = ${f(s.As_real_cm2)} cm²`
        : "Cage indicative ; continuité à confirmer",
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300"><rect width="480" height="300" fill="#fff"/><g font-family="Arial,sans-serif">${body}</g></svg>`;
}
