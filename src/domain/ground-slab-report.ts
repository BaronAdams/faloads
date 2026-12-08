import type { CalculationReport, ReportSelection, ReportBlock } from "./report";
import type { Project } from "@/lib/storage";
import {
  groundSlabSchema,
  groundSlabResults,
  groundSlabDrawing,
  groundSlabLimits,
  groundSlabUsage,
} from "./ground-slab";
export const groundSlabSteps = [
  {
    id: "model",
    title: "Géométrie et support",
    description: "Dimensions, usage et épaisseur nominale",
  },
  {
    id: "loads",
    title: "Actions et poids propre",
    description: "G, Q et charges concentrées à vérifier séparément",
  },
  {
    id: "quantities",
    title: "Surface et volume",
    description: "Quantités de béton issues de la géométrie",
  },
  {
    id: "limits",
    title: "Domaine de la pré-étude",
    description: "Justifications restant à réaliser",
  },
];
export function buildGroundSlabReport(
  project: Project,
  selection: ReportSelection,
  author: string,
  generatedAt: string,
): CalculationReport {
  const m = groundSlabSchema.parse(project.data),
    r = groundSlabResults(m);
  const f = (n: number) =>
    n.toLocaleString("fr-FR", { maximumFractionDigits: 3 });
  const table = (headers: string[], rows: (string | number)[][]) => ({
    kind: "table" as const,
    headers,
    rows: rows.map((row) => row.map((v) => (typeof v === "number" ? f(v) : v))),
  });
  const text = (s: string) => ({ kind: "text" as const, text: s });
  const formula = (latex: string) => ({ kind: "formula" as const, latex });
  const contents: Record<
    string,
    { summary: ReportBlock[]; full: ReportBlock[] }
  > = {
    model: {
      summary: [
        table(
          ["Usage", "Dimensions (m)", "Épaisseur (cm)", "Minimum nominal (cm)"],
          [
            [
              groundSlabUsage[m.usage],
              `${f(m.length)} × ${f(m.width)}`,
              m.thicknessCm,
              r.minimumCm,
            ],
          ],
        ),
        text(
          r.thicknessOk
            ? "Épaisseur nominale minimale atteinte ; résistance non vérifiée."
            : "Épaisseur inférieure au minimum nominal de l’usage sélectionné.",
        ),
        { kind: "svg", svg: groundSlabDrawing(m) },
      ],
      full: [
        text(
          "Minima nominaux : 12 cm pour une maison individuelle, 13 cm pour les autres locaux, 15 cm pour les locaux industriels ou les charges Q > 10 kN/m² ou P > 10 kN. Référence : NF DTU 13.3 (2021), guide CIMbéton Dallages (2024). La catégorie et le domaine exacts sont à confirmer pour le projet.",
        ),
      ],
    },
    loads: {
      summary: [
        table(
          [
            "Poids propre (kN/m²)",
            "G total (kN/m²)",
            "Q (kN/m²)",
            "G + Q (kN/m²)",
            "1,35Gk + 1,5Qk (kN/m²)",
          ],
          [[r.selfWeight, r.G, m.live, r.els, r.elu]],
        ),
        text(
          `Charge ponctuelle renseignée : ${f(m.pointLoad)} kN. Elle n’est pas répartie artificiellement sur toute la surface et nécessite une étude locale.`,
        ),
      ],
      full: [
        formula(
          `g_{pp}=\\gamma h=${m.density}\\times${m.thicknessCm / 100}=${r.selfWeight}\\;\\mathrm{kN/m^2}`,
        ),
        formula(`q_{Ed}=1.35G_k+1.5Q_k=${r.elu}\\;\\mathrm{kN/m^2}`),
      ],
    },
    quantities: {
      summary: [
        table(["Surface (m²)", "Volume de béton (m³)"], [[r.area, r.volume]]),
      ],
      full: [
        formula(`A=LB=${m.length}\\times${m.width}=${r.area}\\;\\mathrm{m^2}`),
        formula(
          `V=Ah=${r.area}\\times${m.thicknessCm / 100}=${r.volume}\\;\\mathrm{m^3}`,
        ),
      ],
    },
    limits: { summary: [text(groundSlabLimits)], full: [] },
  };
  const sections = groundSlabSteps
    .filter((s) => selection[s.id])
    .map((s) => ({
      id: s.id,
      title: s.title,
      detail: selection[s.id] as "full" | "summary",
      blocks: [
        ...(selection[s.id] === "full" ? contents[s.id].full : []),
        ...contents[s.id].summary,
      ],
    }));
  if (!sections.length)
    throw Error("Sélectionnez au moins une étape pour votre note.");
  return {
    project: project.name,
    type: "Dallage sur terre-plein",
    generatedAt,
    author,
    method: "Pré-étude — charges, minimum nominal et quantités ; NF DTU 13.3",
    sections,
  };
}
