import {
  formatReport,
  tableStatus,
  statusColors,
} from "@/domain/report-format";
import type { CalculationReport, ReportBlock } from "@/domain/report";
import { typography } from "@/domain/report-typography";
import { latexSvg } from "./report-pdf";

// Only application-owned syntax is interpolated as Typst code. User text and
// vector images are string literals, so project names cannot execute markup.
const str = (s: string) =>
  `"${s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "�")}"`;
const image = (svg: string, width: number) =>
  `#image(bytes(${str(svg)}), width: ${width.toFixed(2)}pt)`;
const math = (latex: string, size = 10, maxWidth = 485) => {
  const m = latexSvg(latex, size, maxWidth);
  return image(m.svg, m.width);
};
const text = (s: string, maxWidth = 485): string => {
  const t = typography(s);
  if (t.kind === "latex") return math(t.latex, 9, maxWidth);
  return t.runs
    .map((r) =>
      r.script
        ? `#${r.script === "sup" ? "super" : "sub"}[#text(${str(r.text)})]`
        : `#text(${str(r.text)})`,
    )
    .join("");
};
function block(block: Exclude<ReportBlock, { kind: "plan" }>) {
  if (block.kind === "heading")
    return `== ${block.number ? block.number + " " : ""}${text(block.text)}\n\n`;
  if (block.kind === "text") return `${text(block.text)}\n\n`;
  if (block.kind === "formula")
    return `#block(above: 5pt, below: 8pt)[${math(block.latex)}]\n\n`;
  if (block.kind === "calculation")
    return `#block(breakable: false, above: 7pt, below: 9pt)[
#strong[${block.number ? block.number + " " : ""}${text(block.title)}] #linebreak()
#text(size: 7pt, fill: rgb("000000"))[${text(block.reference)}]

${text(block.explanation)}

${math(block.formula)}

#text(size: 7pt, fill: rgb("000000"))[Application numérique]

${math(block.substitution)}

${math(`\\boxed{${block.result}}`)}
${block.conclusion ? `\n${text(block.conclusion)}` : ""}
]\n\n`;
  if (block.kind === "svg")
    return `#align(center)[${image(block.svg, 430)}]\n\n`;
  if (!block.rows.length)
    return '#text(fill: rgb("000000"))[Aucun élément de cette catégorie.]\n\n';
  const cell = (s: string, row: number, col: number) => {
    const status = tableStatus(block, row, col);
    const content = text(s, 485 / block.headers.length - 12);
    return status
      ? `table.cell(fill: rgb("${statusColors[status].background.slice(1)}"))[#text(fill: rgb("000000"))[#strong[${content}]]]`
      : `[${content}]`;
  };
  return `#text(size: ${block.headers.length >= 7 ? 7 : 8}pt)[#table(
columns: (${block.headers.map(() => "1fr").join(", ")}), inset: 5pt,
stroke: (bottom: 0.35pt + rgb("d6dce6")),
table.header(${block.headers.map((h) => `[#strong[${text(h, 485 / block.headers.length - 12)}]]`).join(", ")}),
${block.rows.map((row, ri) => row.map((s, ci) => cell(s, ri, ci)).join(", ")).join(",\n")}
)]\n\n`;
}

/** Self-contained, offline Typst source. Formulae remain LaTeX-rendered vector
 * images, preserving the user's mathematical typography. No Typst packages or
 * CDN are needed. Arial must be available to the compiler; it is not bundled. */
export async function generateReportTypst(input: CalculationReport) {
  const report = formatReport(input);
  const date = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(report.generatedAt));
  const footer = `#text(size: 7pt, fill: rgb("000000"))[#grid(columns: (115pt, 1fr, 75pt), [CaliSigma Structural], [#align(center)[#text(${str("Générée le " + date)})]], [#align(right)[Page #counter(page).display("1 / 1", both: true)]])]`;
  const source = [
    "// CaliSigma Structural — source reproductible. Compiler avec Typst >= 0.13.",
    "// Installer Arial ou utiliser --font-path vers les fichiers Arial licenciés.",
    "// Les formules et les dessins sont des SVG vectoriels incorporés ; aucune ressource distante.",
    `#set document(title: ${str(report.project + " — Note de calcul")}, author: ${str(report.author || "CaliSigma Structural")})`,
    `#set text(font: "Arial", size: 9pt, fill: rgb("000000"), lang: "fr")`,
    `#set par(leading: 0.65em, justify: false)`,
    `#set heading(numbering: none)`,
    `#show heading.where(level: 1): set text(size: 13pt, fill: rgb("000000"))`,
    `#show heading.where(level: 2): set text(size: 11pt, fill: rgb("000000"))`,
    `#set page(paper: "a4", margin: (x: 42pt, top: 45pt, bottom: 48pt), footer: context [${footer}])`,
    `#text(size: 11pt, fill: rgb("000000"))[CaliSigma Structural]\n\n#text(size: 24pt)[Note de calcul]\n\n#text(size: 16pt)[${text(report.project)}]\n\n${text(report.type)}\n\n${text("Auteur / agence : " + (report.author.trim() || "Non renseigné"))}\n\n${text("Établie le " + date)}\n\n${text(report.method)}\n\n`,
    "#outline(title: [Contenu de la note], depth: 2)\n\n",
  ];
  const sheets: Extract<ReportBlock, { kind: "plan" }>[] = [];
  for (const [sectionIndex, s] of report.sections.entries()) {
    if (
      s.id === "reinforcement-plan" &&
      s.blocks.every((b) => b.kind === "plan")
    ) {
      sheets.push(...(s.blocks as Extract<ReportBlock, { kind: "plan" }>[]));
      continue;
    }
    if (s.startNewPage) source.push("#pagebreak(weak: true)\n\n");
    source.push(
      `= ${sectionIndex + 1}. ${text(s.title)}\n\n#text(size: 7pt, fill: rgb("000000"))[${s.detail === "full" ? "Démarche complète" : "Synthèse"}]\n\n`,
    );
    for (const b of s.blocks) {
      if (b.kind === "plan") {
        sheets.push(b);
        continue;
      }
      if (b.kind === "svg") {
        const { renderReportDrawing } = await import("./report-drawing-fonts");
        source.push(block({ ...b, svg: await renderReportDrawing(b.svg) }));
      } else source.push(block(b));
    }
  }
  if (sheets.length) {
    const { renderRcPlan } = await import("./plan-typography");
    for (const p of sheets) {
      const svg = await renderRcPlan(p.plan);
      const landscape = p.plan.width > p.plan.height;
      const width = landscape ? 841.89 : 595.28;
      source.push(
        `#page(paper: "a4", flipped: ${landscape}, margin: 0pt, footer: none)[#place(bottom + left, dx: 42pt, dy: -8pt)[#box(width: ${width - 84}pt)[#context[${footer}]]]${image(svg, width)}]\n\n`,
      );
    }
  }
  return source.join("\n").trimEnd() + "\n";
}
