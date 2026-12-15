import type { ReportBlock } from "../report";
import { reportParameters, reportNumber } from "../report-format";
import type { RCWallModel } from "./wall-model";
import type { RCResult } from "@/lib/rc-engine";
import { wallStiffeningSvg } from "./wall-stiffening-drawing";
import { verificationTable } from "../foundation-verification";

export function wallStiffeningBlocks(
  m: RCWallModel,
  r: RCResult,
): ReportBlock[] {
  const q = r.geometry.section;
  if (!q) return [];
  const table = (
    headers: string[],
    rows: (string | number)[][],
  ): ReportBlock => ({
    kind: "table",
    compact: true,
    headers,
    rows: rows.map((row) =>
      row.map((v) => (typeof v === "number" ? reportNumber(v) : v)),
    ),
  });
  return [
    { kind: "svg", svg: wallStiffeningSvg(m.geometry) },
    {
      kind: "text",
      text: "La section participante comprend le voile et les raidisseurs pleins, de même hauteur et solidaires. Les longueurs participantes sont justifiées par l’étude ; leur largeur efficace et la résistance des jonctions ne sont pas déterminées automatiquement. Les zones communes ne sont comptées qu’une fois.",
    },
    table(
      [
        "Raidisseur",
        "Début x · m",
        "Longueur participante · m",
        "Épaisseur · m",
        "Hauteur · m",
        "Développement",
      ],
      q.stiffeners.map((s: any) => [
        s.name,
        s.position_m,
        s.length_m,
        s.thickness_m,
        s.height_m,
        s.side === "both" ? "Deux faces" : `Face ${s.side}`,
      ]),
    ),
    reportParameters([
      ["Aire de béton", q.area_m2, "m²"],
      ["Centre G · x", q.gx_m, "m"],
      ["Centre G · y", q.gy_m, "m"],
      ["Inertie Ixx", q.Ixx_m4, "m⁴"],
      ["Inertie Iyy", q.Iyy_m4, "m⁴"],
      ["Produit Ixy", q.Ixy_m4, "m⁴"],
    ]),
    table(
      ["Moment", "Valeur fournie · kN·m", "Valeur au centre G · kN·m"],
      [
        ["Dans le plan", m.loads.MEd_in_kNm, q.M_in_G_kNm],
        ["Hors plan", m.loads.MEd_out_kNm, q.M_out_G_kNm],
      ],
    ),
    ...(q.moment_reference === "wall"
      ? [
          {
            kind: "calculation" as const,
            title: "Transport des moments au centre G",
            reference: "Équilibre statique",
            explanation:
              "Les moments fournis au centre du voile principal sont transportés au centre de la section composée. Les signes suivent les axes indiqués ; l’effort normal est positif en compression.",
            formula: String.raw`\begin{aligned}M_{\parallel,G}&=M_{\parallel}+N(L/2-x_G)\\M_{\perp,G}&=M_{\perp}-Ny_G\end{aligned}`,
            substitution: String.raw`\begin{aligned}\Delta x&=L/2-x_G\simeq${reportNumber((m.geometry.length_m / 2 - q.gx_m) * 1000, true)}\;\mathrm{mm},\quad y_G\simeq${reportNumber(q.gy_m * 1000, true)}\;\mathrm{mm}\\M_{\parallel,G}&\simeq${reportNumber(m.loads.MEd_in_kNm, true)}+${reportNumber(m.loads.NEd_kN, true)}\times\frac{(${reportNumber((m.geometry.length_m / 2 - q.gx_m) * 1000, true)})}{1000}\simeq${reportNumber(q.M_in_G_kNm, true)}\;\mathrm{kN\,m}\\M_{\perp,G}&\simeq${reportNumber(m.loads.MEd_out_kNm, true)}-${reportNumber(m.loads.NEd_kN, true)}\times\frac{(${reportNumber(q.gy_m * 1000, true)})}{1000}\simeq${reportNumber(q.M_out_G_kNm, true)}\;\mathrm{kN\,m}\end{aligned}`,
            result: String.raw`N_G=N=${reportNumber(m.loads.NEd_kN, true)}\;\mathrm{kN}`,
          },
        ]
      : [
          {
            kind: "text" as const,
            text: "Les moments fournis sont directement rapportés au centre G de la section composée.",
          },
        ]),
    verificationTable(
      ["Raidisseur", "Condition de maintien", "Application numérique", "Unité"],
      q.stiffeners.flatMap((s: any) => [
        {
          values: [
            s.name,
            "Épaisseur minimale",
            `${reportNumber(s.thickness_m)} ≥ ${reportNumber(m.geometry.thickness_m / 2)}`,
            "m",
          ],
          verified: s.thickness_m >= m.geometry.thickness_m / 2 - 1e-9,
        },
        {
          values: [
            s.name,
            "Longueur minimale",
            `${reportNumber(s.length_m)} ≥ ${reportNumber(m.geometry.height_m / 5)}`,
            "m",
          ],
          verified: s.length_m >= m.geometry.height_m / 5 - 1e-9,
        },
        {
          values: [
            s.name,
            "Même hauteur",
            `${reportNumber(s.height_m)} = ${reportNumber(m.geometry.height_m)}`,
            "m",
          ],
          verified: Math.abs(s.height_m - m.geometry.height_m) < 1e-8,
        },
      ]),
    ),
    table(
      [
        "Raidisseur",
        "Capacité de maintien déclarée justifiée",
        "Maintien retenu",
      ],
      q.stiffeners.map((s: any) => [
        s.name,
        s.restraintConfirmed ? "Oui" : "Non",
        s.restraint_used ? "Oui" : "Non",
      ]),
    ),
    {
      kind: "text",
      text: "Un raidisseur non retenu comme maintien latéral peut rester dans la section résistante. Les conditions de longueur, d’épaisseur, de hauteur et d’absence d’ouverture sont distinctes de la participation à la section. La réduction supplémentaire 0,85 pour liaisons rigides n’est pas appliquée.",
    },
    {
      kind: "text",
      text: "Pour le voile principal, la plus grande longueur efficace des panneaux libres est retenue. Les raidisseurs gardent leur longueur efficace propre, sans réduction par le voile principal.",
    },
    table(
      [
        "Panneau",
        "Début x · m",
        "Fin x · m",
        "Largeur libre · m",
        "β",
        "l₀ · m",
      ],
      q.panels.map((p: any, i: number) => [
        String(i + 1),
        p.start_m,
        p.end_m,
        p.end_m - p.start_m,
        p.beta,
        p.l0_m,
      ]),
    ),
    table(
      ["Partie", "Épaisseur · m", "l₀ · m", "λ", "N · kN"],
      q.parts.map((p: any) => [
        p.name,
        p.thickness,
        p.l0_m,
        p.lambda_,
        p.NEd_kN,
      ]),
    ),
  ];
}

export function stiffenedStressCalculation(
  m: RCWallModel,
  r: RCResult,
): Extract<ReportBlock, { kind: "calculation" }> {
  const q = r.geometry.section,
    f = (n: number) => reportNumber(n, true);
  return {
    kind: "calculation",
    title: "Contraintes et bandes de la section composée",
    reference: "EC2 §§5.7, 5.8, 6.1 et 9.6",
    explanation:
      "Répartition élastique linéaire dans la section composée. Intégration sur les bandes du voile et des prolongements des raidisseurs ; second ordre local dans l’épaisseur de chaque partie. Les efforts normaux et les premiers moments du champ de contraintes sont conservés. Le ferraillage uniforme est l’enveloppe des besoins ; aucune redistribution plastique n’est créditée.",
    formula: String.raw`\begin{aligned}\sigma(x,y)&=\frac{N}{A}+a(x-x_G)+b(y-y_G),\quad N_i=\int_{A_i}\sigma\,dA\\\begin{pmatrix}I_{yy}&I_{xy}\\I_{xy}&I_{xx}\end{pmatrix}\begin{pmatrix}a\\b\end{pmatrix}&=\begin{pmatrix}M_{\parallel,G}\\M_{\perp,G}\end{pmatrix}\end{aligned}`,
    substitution: String.raw`\begin{aligned}\sigma(x,y)&=\frac{${f(m.loads.NEd_kN)}}{${f(q.area_m2)}}+(${f(q.stress_a_kPa_m)})(x-(${f(q.gx_m)}))+(${f(q.stress_b_kPa_m)})(y-(${f(q.gy_m)}))\;\mathrm{kPa}\\M_{\parallel,G}&=${f(q.M_in_G_kNm)}\;\mathrm{kN\,m},\quad M_{\perp,G}=${f(q.M_out_G_kNm)}\;\mathrm{kN\,m}\end{aligned}`,
    result: String.raw`\sum N_i=${f(m.loads.NEd_kN)}\;\mathrm{kN},\quad n_{bandes}=${r.strips.length}`,
  };
}
