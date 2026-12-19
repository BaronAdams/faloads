/** Real Arial/TeX and PDF export audit; run against a local Vite instance. */
import { chromium, expect } from "@playwright/test";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { seedTestArial } from "./test-arial.mjs";
const out = resolve(process.env.RETAINING_PLAN_OUTPUT || "work/audit/plots");
mkdirSync(out, { recursive: true });
const fixture = JSON.parse(
  readFileSync("tools/fixtures/retaining-example.json", "utf8"),
);
const base = process.env.RC_DEV_URL || "http://127.0.0.1:1420";
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "info") console.log(m.text());
  });
  await page.goto(base);
  await seedTestArial(page);
  const result = await page.evaluate(async (fixture) => {
    const { retainingSchema } = await import("/src/domain/retaining/model.ts");
    const { calculateRC } = await import("/src/lib/rc-engine.ts");
    const { buildRetainingReport } =
      await import("/src/domain/retaining/report.ts");
    const { defaultReportSelection } = await import("/src/domain/report.ts");
    const { generateReportPdf } = await import("/src/lib/report-pdf.ts");
    const { renderRcPlan } = await import("/src/lib/plan-typography.ts");
    const { base64 } = await import("/src/lib/arial-fonts.ts");
    const results = [];
    for (const type of ["t", "l"]) {
      const m = structuredClone(fixture.data);
      m.geometry.type = type;
      if (type === "l")
        Object.assign(m.geometry, {
          toe: 0,
          heel: 3.1,
          base: 0.85,
          depth: 0.85,
        });
      m.plan = {
        plotLength: 5.5,
        exposure: "XC2",
        stockLength: 12,
        coverConfirmed: true,
        titleBlock: {
          organization: "CaliSigma · exemple sans site réel",
          client: "Démonstration",
          architect: "Démonstration",
          drawnBy: "Bureau d’études",
          designer: "Bureau d’études",
          checkedBy: "À désigner",
          number: `MS-${type.toUpperCase()}-01`,
        },
      };
      const model = retainingSchema.parse(m),
        r = await calculateRC(model);
      const date = new Date().toISOString(),
        project = {
          id: type,
          name: `Mur ${type === "t" ? "en T" : "en L"} · plot de 5,50 m · exemple synthétique`,
          type: "retaining",
          createdAt: date,
          updatedAt: date,
          data: model,
        };
      const report = buildRetainingReport(
        project,
        model,
        r,
        defaultReportSelection("retaining", model),
        "CaliSigma",
        date,
      );
      const plans = report.sections
        .flatMap((s) => s.blocks)
        .filter((b) => b.kind === "plan");
      if (!plans.length) throw Error("Calcul défavorable : aucune planche.");
      const svgs = [];
      for (const [i, b] of plans.entries()) {
        console.info(`Composition ${type} ${i + 1}/${plans.length}`);
        svgs.push(await renderRcPlan(b.plan));
      }
      const pdf = await generateReportPdf(report),
        drawings = await generateReportPdf(report, true);
      results.push({
        type,
        model,
        plans: plans.map((b) => b.plan),
        svgs,
        pdf: base64(pdf),
        drawings: base64(drawings),
      });
    }
    return results;
  }, fixture);
  for (const item of result) {
    writeFileSync(
      resolve(out, `mur-${item.type}-note.pdf`),
      Buffer.from(item.pdf, "base64"),
    );
    writeFileSync(
      resolve(out, `mur-${item.type}-plans.pdf`),
      Buffer.from(item.drawings, "base64"),
    );
    writeFileSync(
      resolve(out, `mur-${item.type}-model.json`),
      JSON.stringify(item.model, null, 2),
    );
    for (const [i, svg] of item.svgs.entries()) {
      writeFileSync(resolve(out, `${item.type}-${i + 1}.svg`), svg);
      writeFileSync(
        resolve(out, `${item.type}-${i + 1}.json`),
        JSON.stringify(item.plans[i]),
      );
    }
  }
  expect(errors).toEqual([]);
  console.log(`Plans réels enregistrés : ${out}`);
} finally {
  await browser.close();
}
