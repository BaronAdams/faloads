import { calculatedSpacingCm } from "../rc/reinforcement-spacing";
import type { RetainingModel } from "./model";
import type { RCResult } from "@/lib/rc-engine";
import type { ReportBlock } from "../report";
import { reportNumber } from "../report-format";
import { verificationTable } from "../foundation-verification";
const n = (v: number) => reportNumber(v, true),
  f = (v: number) => reportNumber(v);
export function retainingSteelBlocks(
  m: RetainingModel,
  r: RCResult,
  full: boolean,
): ReportBlock[] {
  const text = (text: string): ReportBlock => ({ kind: "text", text }),
    formula = (latex: string): ReportBlock => ({ kind: "formula", latex });
  if (!r.geo.ok)
    return [
      text(
        "Dimensionnement Béton Armé suspendu. Corriger les contrôles géotechniques et compléter les justifications requises.",
      ),
    ];
  const blocks: ReportBlock[] = [
    text(
      "Calcul selon EN 1992-1-1 : sections horizontales du voile en console, patin et talon au nu du voile. Les sollicitations sont enveloppées à l’ELU ; les contraintes sont contrôlées à l’ELS caractéristique. Les aciers tendus et comprimés sont calculés en flexion simple, sans crédit de compression axiale du voile. Dans les applications numériques : b, h, d et z en mm, moments en kN·m et contraintes en MPa ; le facteur 100 convertit les mm² en cm².",
    ),
    formula(
      String.raw`M_{voile}(z)=K_{ah}\left(\gamma_G\gamma\frac{(H-z)^3}{6}+(\gamma_g g+\gamma_q q)\frac{(H-z)^2}{2}\right)`,
    ),
    formula(
      String.raw`M_{semelle}=\int_a^b[p_{sol}(x)-p_{desc}(x)]|x-x_{nu}|\,dx,\quad V_{semelle}=\int_a^b[p_{sol}(x)-p_{desc}(x)]\,dx`,
    ),
    text(
      "En cas d’inversion de flexion, la face tendue est précisée séparément. Le cisaillement est vérifié au nu, sans réduction favorable. Les nappes opposées et de répartition respectent leurs minima ; l’enveloppe des aciers verticaux est prolongée sur toute la hauteur du voile sur le plan de principe.",
    ),
  ];
  for (const s of r.reinforcement.sections) {
    const t = s.trace,
      b = s.width * 1000,
      h = s.thickness * 1000,
      fcd = m.materials.fck / 1.5,
      fctm = 0.3 * m.materials.fck ** (2 / 3),
      unit = s.width === 1 ? "cm^2/m" : "cm^2",
      mlim = (t.mu_limit * b * t.d_mm ** 2 * fcd) / 1e6,
      minFace = (0.001 * b * h) / 100,
      as = s.main.area_mm2 / 100,
      as2 = t.As2_calc_mm2 / 100,
      ratio = s.symmetric ? 1 : 0.2,
      opp = Math.max(as2, ratio * as, minFace),
      dist = Math.max(0.2 * as, minFace);
    blocks.push(
      { kind: "heading", text: s.label },
      text(
        `${s.face} · largeur ${f(s.width)} m · épaisseur ${f(s.thickness)} m.`,
      ),
      {
        kind: "table",
        compact: true,
        headers: ["MEd · kN·m", "Mser · kN·m", "VEd · kN", "d · m", "d′ · m"],
        rows: [[s.M, s.Ms, s.V, t.d_mm / 1000, t.dp_mm / 1000].map(f)],
      },
    );
    if (full)
      blocks.push(
        formula(
          String.raw`\mu=\frac{M_{Ed}}{bd^2f_{cd}}=\frac{${n(s.M)}\times10^6}{${n(b)}\times${n(t.d_mm)}^2\times${n(fcd)}}=${n(t.mu)},\quad\mu_{lim}=${n(t.mu_limit)}`,
        ),
        formula(
          String.raw`\alpha=\frac{1-\sqrt{1-2\min(\mu;\mu_{lim})}}{0.8}=${n(t.alpha)},\quad z=${n(t.z_mm / 1000)}\;\mathrm{m},\quad\sigma_s=${n(t.sigma_s_MPa)}\;\mathrm{MPa}`,
        ),
      );
    if (t.As2_calc_mm2 === 0)
      blocks.push(
        formula(
          String.raw`A_{s,calc}=\frac{M_{Ed}}{z\sigma_s}=\frac{${n(s.M)}\times10^6}{${n(t.z_mm)}\times${n(t.sigma_s_MPa)}\times100}=${n(t.As1_calc_mm2 / 100)}\;\mathrm{${unit}}`,
        ),
      );
    else
      blocks.push(
        formula(
          String.raw`M_{lim}=${n(mlim)}\;\mathrm{kN\,m},\quad A'_{s,calc}=\frac{(M_{Ed}-M_{lim})10^6}{(d-d')\sigma'_s\times100}=\frac{(${n(s.M)}-${n(mlim)})10^6}{(${n(t.d_mm)}-${n(t.dp_mm)})${n(t.sigma_s2_MPa)}\times100}=${n(as2)}\;\mathrm{${unit}}`,
        ),
        formula(
          String.raw`A_{s,calc}=\frac{M_{lim}10^6}{z\sigma_s\times100}+A'_{s,calc}\frac{\sigma'_s}{\sigma_s}=\frac{${n(mlim)}10^6}{${n(t.z_mm)}\times${n(t.sigma_s_MPa)}\times100}+${n(as2)}\frac{${n(t.sigma_s2_MPa)}}{${n(t.sigma_s_MPa)}}=${n(t.As1_calc_mm2 / 100)}\;\mathrm{${unit}}`,
        ),
      );
    blocks.push(
      formula(
        String.raw`A_{s,min}=\frac{\max\left(0.26\frac{f_{ctm}}{f_{yk}}bd;\,0.0013bd\right)}{100}=\frac{\max\left(0.26\frac{${n(fctm)}}{${n(m.materials.fyk)}}${n(b)}\times${n(t.d_mm)};\,0.0013\times${n(b)}\times${n(t.d_mm)}\right)}{100}=${n(t.As_min_mm2 / 100)}\;\mathrm{${unit}}`,
      ),
      formula(
        String.raw`\boxed{A_{s,req}=\max(A_{s,calc};A_{s,min})=\max(${n(t.As1_calc_mm2 / 100)};${n(t.As_min_mm2 / 100)})=${n(t.As1_req_mm2 / 100)}\;\mathrm{${unit}}}`,
      ),
      formula(
        String.raw`A_{s,opp,req}=\max(A'_{s,calc};${n(ratio)}A_{s,prov};0.001bh/100)=\max(${n(as2)};${n(ratio * as)};${n(minFace)})=${n(opp)}\;\mathrm{${unit}}`,
      ),
      formula(
        String.raw`A_{s,rep,req}=\max(0.20A_{s,prov};0.001bh/100)=\max(${n(0.2 * as)};${n(minFace)})=${n(dist)}\;\mathrm{${unit}}`,
      ),
      {
        kind: "table",
        compact: true,
        headers: [
          "Nappe",
          "Disposition",
          "As fournie · " + (s.width === 1 ? "cm²/m" : "cm²"),
          "Espacement · cm",
        ],
        rows: [
          ["Principale", s.main],
          ["Face opposée", s.opposite],
          ["Répartition", s.secondary],
        ].map(([label, bars]: any) => [
          label,
          `${bars.count} HA${bars.phi}${s.width === 1 ? "/m" : ""}`,
          f(bars.area_mm2 / 100),
          calculatedSpacingCm(bars.spacing / 10),
        ]),
      },
      {
        ...verificationTable(
          ["Contrôle", "Application numérique", "Unité"],
          s.checks.map((c: any) => ({
            values: [
              c.name,
              `${f(c.value)} ${c.ok ? "≤" : ">"} ${f(c.limit)}`,
              c.unit,
            ],
            verified: c.ok,
          })),
        ),
        compact: true,
      },
    );
    if (full)
      blocks.push(
        formula(
          String.raw`V_{Rd,c}=\max\left[\frac{0.18}{\gamma_C}k(100\rho_l f_{ck})^{1/3};\,0.035k^{3/2}\sqrt{f_{ck}}\right]bd=${n(s.shear.VRdc_kN)}\;\mathrm{kN}`,
        ),
        formula(
          String.raw`l_{bd}=\max\left(\frac{\phi\sigma_{sd}}{4f_{bd}};\,10\phi;\,100\right)=${n(s.anchorage)}\;\mathrm{mm},\quad f_{bd}=2.25\times0.70f_{ctm}/1.50`,
        ),
      );
  }
  blocks.push(
    text(
      "Dispositions communes : espacement ≤ min(250 mm ; 2h), distance libre ≥ max(φ ; 20 mm ; dg + 5 mm), aciers totaux ≤ 4 % de la section de béton. ELS : section homogénéisée fissurée ou non fissurée selon le moment ; σs ≤ 0,80 fyk et σc ≤ 0,60 fck.",
    ),
    ...r.limits.map(text),
    text(
      "Les ancrages, recouvrements, nœuds et dispositions de maîtrise de la fissuration sont à compléter avant exécution.",
    ),
  );
  return blocks;
}
