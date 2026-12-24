import {
  formatReport,
  tableStatus,
  statusColors,
} from "@/domain/report-format";
import type {
  Content,
  ContentText,
  ContentSvg,
  TDocumentDefinitions,
} from "pdfmake/interfaces";
import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import "mathjax-full/js/input/tex/ams/AmsConfiguration.js";
import { typography } from "@/domain/report-typography";
import type { CalculationReport, ReportBlock } from "@/domain/report";

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const mathDocument = mathjax.document("", {
  InputJax: new TeX({
    packages: ["base", "ams"],
    formatError: (_jax: unknown, error: { message: string }) => {
      throw Error(`Expression LaTeX invalide : ${error.message}`);
    },
  }),
  OutputJax: new SVG({ fontCache: "none" }),
});
export function latexSvg(latex: string, fontSize = 10, maxWidth = 490) {
  const node = mathDocument.convert(latex, { display: true }),
    rendered = adaptor.outerHTML(node),
    svg = rendered.match(/<svg[\s\S]*<\/svg>/)?.[0];
  if (!svg || /data-mml-node="merror"/.test(svg))
    throw Error("La formule n’a pas pu être mise en page.");
  const box = svg
    .match(/viewBox="([^"]+)"/)?.[1]
    .split(/\s+/)
    .map(Number);
  if (!box || box.length !== 4 || !box.every(Number.isFinite))
    throw Error("Dimensions de la formule invalides.");
  const width = Math.max(1, Math.min(maxWidth, (box[2] / 1000) * fontSize)),
    height = (width * box[3]) / box[2];
  return {
    svg: svg
      .replace(/currentColor/g, "#000000")
      .replace(/width="[^"]*"/, `width="${width}"`)
      .replace(/height="[^"]*"/, `height="${height}"`),
    width,
    height,
  };
}
// Arial is reserved for text, including correctly positioned scripts in mixed labels.
const wrap = (s: string) =>
  s.replace(/[\u202f\u00a0]/g, " ").replace(/\S{24}/g, "$&\u200b");
export function pdfText(
  s: string,
  fontSize = 9,
  maxWidth = 490,
  supports?: (text: string) => boolean,
): ContentText | ContentSvg {
  const style = typography(s, { supports });
  if (style.kind === "latex") {
    const math = latexSvg(style.latex, fontSize, maxWidth);
    return { svg: math.svg, width: math.width, height: math.height };
  }
  return {
    color: "#000000",
    fontSize,
    text: style.runs.map((r) => ({
      text: wrap(r.text),
      ...(r.script ? { [r.script]: true } : {}),
      font: "Arial",
    })),
  };
}
function blockContent(
  block: Exclude<ReportBlock, { kind: "plan" }>,
  supports?: (text: string) => boolean,
): Content {
  const label = (s: string, size = 9, width = 490) =>
    pdfText(s, size, width, supports);
  if (block.kind === "heading")
    return {
      ...label(`${block.number ? block.number + " " : ""}${block.text}`, 11),
      fontSize: 11,
      bold: true,
      color: "#000000",
      margin: [0, 13, 0, 5],
      headlineLevel: 2,
    };
  if (block.kind === "calculation") {
    const math = (latex: string): Content => {
      const m = latexSvg(latex, 10, 485);
      return {
        svg: m.svg,
        width: m.width,
        height: m.height,
        margin: [8, 3, 0, 5],
      };
    };
    return {
      unbreakable: true,
      margin: [0, 6, 0, 9],
      stack: [
        {
          ...label(`${block.number ? block.number + " " : ""}${block.title}`),
          bold: true,
          color: "#000000",
          margin: [0, 0, 0, 3],
        },
        {
          ...label(block.reference, 7),
          fontSize: 7,
          color: "#000000",
          margin: [0, 0, 0, 4],
        },
        { ...label(block.explanation), margin: [0, 0, 0, 4] } as Content,
        math(block.formula),
        { text: "Application numérique", fontSize: 7, color: "#000000" },
        math(block.substitution),
        math(`\\boxed{${block.result}}`),
        ...(block.conclusion
          ? [{ ...label(block.conclusion), margin: [0, 2, 0, 0] } as Content]
          : []),
      ],
    };
  }
  if (block.kind === "text")
    return { ...label(block.text), margin: [0, 4, 0, 8] } as Content;
  if (block.kind === "formula") {
    const math = latexSvg(block.latex);
    return {
      svg: math.svg,
      width: math.width,
      height: math.height,
      margin: [0, 6, 0, 10],
    };
  }
  if (block.kind === "svg")
    return {
      svg: block.svg,
      width: block.width ?? 430,
      alignment: "center",
      margin: [0, 8, 0, 12],
    };
  if (!block.rows.length)
    return {
      text: "Aucun élément de cette catégorie dans le modèle.",
      color: "#000000",
      margin: [0, 4, 0, 8],
    };
  return {
    table: {
      headerRows: 1,
      keepWithHeaderRows: 1,
      dontBreakRows: true,
      widths: block.headers.map(() => "*"),
      body: [
        block.headers.map((text) => ({
          ...label(
            text,
            block.headers.length >= 7 ? 7 : 8,
            511 / block.headers.length - 9,
          ),
          bold: true,
          fillColor: "#e8edf5",
          color: "#000000",
        })),
        ...block.rows.map((row, ri) =>
          row.map((text, ci) => ({
            ...(tableStatus(block, ri, ci)
              ? {
                  fillColor:
                    statusColors[tableStatus(block, ri, ci)!].background,
                  color: "#000000",
                  bold: true,
                }
              : {}),
            ...label(
              text,
              block.headers.length >= 7 ? 7 : 8,
              511 / block.headers.length - 9,
            ),
          })),
        ),
      ],
    },
    fontSize: block.headers.length >= 7 ? 7 : 8,
    margin: [0, block.compact ? 4 : 6, 0, block.compact ? 8 : 12],
    layout: {
      hLineColor: () => "#d6dce6",
      vLineWidth: () => 0,
      hLineWidth: (i: number) => (i === 1 ? 0.8 : 0.35),
      paddingTop: () => (block.compact ? 3 : 5),
      paddingBottom: () => (block.compact ? 3 : 5),
      paddingLeft: () => 4,
      paddingRight: () => 4,
    },
  };
}
function planPage(
  plan: import("@/domain/rc/plans").RCPlan,
  svg?: string,
  first = false,
): Content {
  const portrait = plan.height > plan.width;
  return {
    ...(svg
      ? {
          svg,
          width: portrait ? 595.28 : 841.89,
          height: portrait ? 841.89 : 595.28,
          absolutePosition: { x: 0, y: 0 },
        }
      : { text: `Plan LaTeX : ${plan.title}` }),
    ...(!first ? { pageBreak: "before" as const } : {}),
    pageOrientation: portrait ? "portrait" : "landscape",
  };
}

export function reportDocument(
  input: CalculationReport,
  plans?: Map<ReportBlock, string>,
  supports?: (text: string) => boolean,
): TDocumentDefinitions {
  const report = formatReport(input);
  const date = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(report.generatedAt));
  const content: Content[] = [
    { text: "CaliSigma Structural", style: "brand" },
    { text: "Note de calcul", style: "documentTitle" },
    {
      ...pdfText(wrap(report.project), 16, 490, supports),
      style: "projectTitle",
    },
    { ...pdfText(report.type, 11, 490, supports), style: "subtitle" },
    {
      ...pdfText(
        `Auteur / agence : ${report.author.trim() || "Non renseigné"}`,
        9,
        490,
        supports,
      ),
      margin: [0, 10, 0, 3],
    },
    { text: `Établie le ${date}`, color: "#000000", margin: [0, 0, 0, 10] },
    { ...pdfText(report.method, 9, 490, supports), style: "method" },
    {
      text: "Contenu de la note",
      style: "sectionTitle",
      margin: [0, 15, 0, 8],
    },
    {
      ol: report.sections.map((s) =>
        pdfText(
          `${s.title} · ${s.detail === "full" ? "démarche complète" : "synthèse"}`,
          9,
          490,
          supports,
        ),
      ),
      margin: [0, 0, 0, 18],
    },
  ];
  const technical = report.sections.some((s) =>
    s.blocks.some((b) => b.kind === "plan" || b.kind === "calculation"),
  );
  const sheets: ReportBlock[] = [];
  const chapterStarts = new Set<string>();
  for (const [i, s] of report.sections.entries()) {
    if (
      s.id === "reinforcement-plan" &&
      s.blocks.every((b) => b.kind === "plan")
    ) {
      sheets.push(...s.blocks);
      continue;
    }
    const id = `report-chapter-${i}`;
    if (
      s.startNewPage ??
      (technical &&
        (i === 0 || ["analysis", "longitudinal", "checks"].includes(s.id)))
    )
      chapterStarts.add(id);
    const heading = {
      id,
      ...pdfText(`${i + 1}. ${s.title}`, 13, 490, supports),
      style: "sectionTitle",
      headlineLevel: 1,
    } as Content;
    // Short prose sections (in particular the scope of an estimate) must keep
    // their heading and paragraphs together, even at the bottom of a page.
    if (
      s.blocks.length > 0 &&
      s.blocks.every((block) => block.kind === "text") &&
      s.blocks.reduce(
        (length, block) =>
          length + (block.kind === "text" ? block.text.length : 0),
        0,
      ) <= 1600
    ) {
      content.push({
        stack: [
          // The group already keeps its heading and paragraphs together.
          // A callback on a nested heading can discard pdfmake's temporary
          // unbreakable layout, losing content and leaving an empty page.
          {
            ...pdfText(`${i + 1}. ${s.title}`, 13, 490, supports),
            style: "sectionTitle",
          } as Content,
          ...s.blocks.map((block) =>
            blockContent(block as { kind: "text"; text: string }, supports),
          ),
        ],
        unbreakable: true,
      });
      continue;
    }
    content.push(heading);
    for (let j = 0; j < s.blocks.length; j++) {
      const block = s.blocks[j],
        next = s.blocks[j + 1];
      if (
        block.kind === "heading" &&
        (next?.kind === "calculation" || next?.kind === "text")
      ) {
        const title = blockContent(block, supports) as ContentText & {
          headlineLevel?: number;
        };
        // Reserve both together. A page-break callback on the nested title can
        // discard pdfmake's temporary unbreakable layout, so the group owns it.
        delete title.headlineLevel;
        content.push({
          unbreakable: true,
          stack: [title, blockContent(next, supports)],
        });
        j++;
        continue;
      }
      if (block.kind === "plan") {
        sheets.push(block);
        continue;
      }
      content.push(blockContent(block, supports));
    }
    if (s.blocks.some((b) => b.kind === "plan"))
      content.push({
        text: "Les planches A4 avec cartouche sont jointes en fin de note.",
        color: "#000000",
      });
  }
  for (const block of sheets) {
    if (block.kind !== "plan") continue;
    const svg = plans?.get(block);
    if (!svg && plans) throw Error("Le plan LaTeX n’a pas été composé.");
    content.push(planPage(block.plan, svg));
  }
  return {
    pageSize: "A4",
    pageMargins: [42, 45, 42, 48],
    info: {
      title: `${report.project} — Note de calcul`,
      author: report.author || "CaliSigma Structural",
      creator: "CaliSigma Structural",
      subject: report.type,
      creationDate: new Date(report.generatedAt),
    },
    defaultStyle: {
      font: "Arial",
      fontSize: 9,
      lineHeight: 1.2,
      color: "#000000",
    },
    styles: {
      brand: { fontSize: 11, color: "#000000", margin: [0, 0, 0, 12] },
      documentTitle: { fontSize: 24, margin: [0, 0, 0, 6] },
      projectTitle: { fontSize: 16, margin: [0, 0, 0, 4] },
      subtitle: { fontSize: 11, color: "#000000" },
      method: { fontSize: 9, color: "#000000", margin: [0, 4, 0, 8] },
      sectionTitle: {
        fontSize: 13,
        bold: true,
        color: "#000000",
        margin: [0, 14, 0, 6],
      },
    },
    footer: (page, total) => {
      const sheet = sheets[page - (total - sheets.length) - 1];
      if (sheet?.kind === "plan" && sheet.plan.footer === "embedded")
        return { text: "" };
      return {
        margin: [42, page > total - sheets.length ? 35 : 12, 42, 0],
        fontSize: 7,
        color: "#000000",
        columns: [
          { text: "CaliSigma Structural", width: 115 },
          { text: `Générée le ${date}`, alignment: "center", width: "*" },
          { text: `Page ${page} / ${total}`, alignment: "right", width: 70 },
        ],
      };
    },
    // A trailing table margin may already have advanced to a fresh page.
    // Do not add another chapter break when that page has no content yet.
    pageBreakBefore: (current, following, _next, previous) => {
      const page = current.startPosition?.pageNumber;
      // pdfmake includes ancestor stacks in `previous`, even when they started
      // on an earlier page and have painted nothing on this fresh page.
      const hasContent =
        page != null &&
        previous.some(
          (node) => !node.stack && node.startPosition?.pageNumber === page,
        );
      return (
        hasContent &&
        (chapterStarts.has(current.id ?? "") ||
          (!!current.headlineLevel && following.length === 0))
      );
    },
    content,
  };
}
async function fontVfs() {
  const { arialFonts, base64, arialStyles } = await import("./arial-fonts");
  const faces = await arialFonts();
  return Object.fromEntries(
    arialStyles.map((style) => [
      `Arial-${style}.ttf`,
      base64(faces[style].bytes),
    ]),
  );
}
export async function generateReportPdf(
  report: CalculationReport,
  onlyPlans = false,
): Promise<Uint8Array> {
  const [module, vfs] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    fontVfs(),
  ]);
  const pdfMake = module.default;
  const fonts = {
    Arial: {
      normal: "Arial-normal.ttf",
      bold: "Arial-bold.ttf",
      italics: "Arial-italics.ttf",
      bolditalics: "Arial-bolditalics.ttf",
    },
  };
  const plans = new Map<ReportBlock, string>();
  const planBlocks = report.sections
    .flatMap((s) => s.blocks)
    .filter((b) => b.kind === "plan");
  if (planBlocks.length) {
    const { renderRcPlan } = await import("./plan-typography");
    for (const block of planBlocks)
      if (block.kind === "plan")
        plans.set(block, await renderRcPlan(block.plan));
  }
  const prepared = structuredClone(report);
  const { renderReportDrawing } = await import("./report-drawing-fonts");
  for (let i = 0; i < prepared.sections.length; i++)
    for (let j = 0; j < prepared.sections[i].blocks.length; j++) {
      const block = prepared.sections[i].blocks[j];
      if (block.kind === "svg")
        block.svg = await renderReportDrawing(block.svg);
      if (block.kind === "plan")
        plans.set(block, plans.get(report.sections[i].blocks[j])!);
    }
  const { arialFonts } = await import("./arial-fonts");
  const faces = Object.values(await arialFonts());
  const supports = (text: string) =>
    faces.every((face) =>
      Array.from(text).every(
        (c) => /\s|\u200b/.test(c) || face.font.charToGlyphIndex(c) > 0,
      ),
    );
  const definition = reportDocument(prepared, plans, supports);
  if (onlyPlans) {
    definition.pageOrientation =
      planBlocks[0]?.plan.height === 297 ? "portrait" : "landscape";
    definition.pageMargins = 0;
    definition.footer = undefined;
    definition.content = planBlocks.map((block, i) =>
      planPage(block.plan, plans.get(block), i === 0),
    );
  }
  const pdf = pdfMake.createPdf(definition, undefined, fonts, vfs);
  return new Promise((resolve, reject) => {
    try {
      const stream = pdf.getStream();
      const chunks: Uint8Array[] = [];
      stream.on("data", (data: Uint8Array) => chunks.push(data));
      stream.on("error", reject);
      stream.on("end", () => {
        const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
        let offset = 0;
        for (const c of chunks) {
          out.set(c, offset);
          offset += c.length;
        }
        resolve(out);
      });
      stream.end();
    } catch (e) {
      reject(e);
    }
  });
}
