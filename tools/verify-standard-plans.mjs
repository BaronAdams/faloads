import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { seedTestArial } from "./test-arial.mjs";
const out = process.env.PLAN_AUDIT_OUT || "work/audit/standard-plans";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.RC_DEV_URL || "http://127.0.0.1:1420");
  await seedTestArial(page);
  const wallModels = ["VT-01", "VU-01"].map((n) =>
    JSON.parse(readFileSync(`docs/voiles-T-et-U/${n}.json`, "utf8")),
  );
  for (const kind of (
    process.env.PLAN_AUDIT_KINDS ||
    "beam,column,footing,strip,wall,wall-t,wall-u,tie"
  ).split(",")) {
    const data = await page.evaluate(
      async ({ kind, wallModels }) => {
        const { rcBeamDefaults, rcColumnDefaults } =
          await import("/src/domain/rc/model.ts");
        const { rcWallDefaults, rcTieDefaults } =
          await import("/src/domain/rc/wall-model.ts");
        const { calculateRC } = await import("/src/lib/rc-engine.ts");
        const { rcPlans } = await import("/src/domain/rc/plans.ts");
        const { wallPlans } = await import("/src/domain/rc/wall-plans.ts");
        const { tiePlans } =
          await import("/src/domain/rc/standard-wall-plan.ts");
        const { foundationDefaults, design } =
          await import("/src/domain/foundation.ts");
        const { foundationReinforcementPlans } =
          await import("/src/domain/foundation-drawing.ts");
        const { generateReportPdf } = await import("/src/lib/report-pdf.ts");
        const { base64 } = await import("/src/lib/arial-fonts.ts");
        const meta = {
          project: "Résidence des Jardins · Niveau 1",
          author: "Bureau d’études",
          date: "18/12/2026",
        };
        let plans, model, result;
        if (kind === "footing" || kind === "strip") {
          model = {
            ...foundationDefaults(),
            net: 800,
            settlementReference: "Vérification G2",
            stabilityReference: "Vérification G2",
            differentialReference: "Vérification G2",
          };
          if (kind === "strip")
            Object.assign(model, {
              B: 1.2,
              h: 0.5,
              b: 0.25,
              ultimate: 150,
              service: 110,
              sustained: 80,
              phi: 12,
            });
          result = design(model, kind === "strip", "C25/30");
          plans = foundationReinforcementPlans(
            model,
            kind === "strip",
            "C25/30",
            result,
            meta,
          );
        } else {
          model =
            kind === "beam"
              ? rcBeamDefaults()
              : kind === "column"
                ? rcColumnDefaults()
                : kind === "tie"
                  ? rcTieDefaults()
                  : kind === "wall-t"
                    ? wallModels[0]
                    : kind === "wall-u"
                      ? wallModels[1]
                      : rcWallDefaults();
          if (kind === "beam") model.analysis.construction = "monolithic";
          result = await calculateRC(model);
          plans =
            kind === "tie"
              ? tiePlans(model, result, meta)
              : model.kind === "rc-wall"
                ? wallPlans(model, result, meta)
                : rcPlans(model, result, meta);
        }
        if (!plans.length)
          throw Error(
            "Plan suspendu " + kind + " " + JSON.stringify(result.baIssues),
          );
        const pdf = await generateReportPdf(
          {
            project: meta.project,
            type: kind,
            author: meta.author,
            generatedAt: new Date().toISOString(),
            method: "EN 1992-1-1",
            sections: [
              {
                id: "plans",
                title: "Plans",
                detail: "full",
                blocks: plans.map((plan) => ({ kind: "plan", plan })),
              },
            ],
          },
          true,
        );
        return { pdf: base64(pdf), plans, model, result };
      },
      { kind, wallModels },
    );
    expect(data.plans).toHaveLength(2);
    writeFileSync(`${out}/${kind}.pdf`, Buffer.from(data.pdf, "base64"));
    delete data.pdf;
    writeFileSync(`${out}/${kind}.json`, JSON.stringify(data));
    console.log(kind, data.plans.length);
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
