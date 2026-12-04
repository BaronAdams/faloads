import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { seedTestArial } from "./test-arial.mjs";
const dir = "docs/beam-anchorage-preview";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const mobile of [false, true]) {
    const mode = mobile ? "mobile" : "desktop";
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1000 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    if (!mobile)
      await page.addInitScript(() =>
        Object.assign(window, {
          isTauri: true,
          __TAURI_INTERNALS__: {
            invoke: async (command, args) => {
              if (command === "read_workspace")
                return JSON.parse(
                  localStorage.getItem("structcalc.workspace.v1") ?? "null",
                );
              if (command === "write_workspace")
                localStorage.setItem(
                  "structcalc.workspace.v1",
                  JSON.stringify(args.value),
                );
              return null;
            },
          },
        }),
      );
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:1420/");
    await seedTestArial(page);
    await page.getByRole("button", { name: "Passer la présentation" }).click();
    await page.goto("http://127.0.0.1:1420/#/new/beam-size");
    await page
      .getByLabel("Nom du projet", { exact: true })
      .fill("Poutre B1 — Ancrages EC2");
    await page
      .getByRole("button", { name: "Créer l’étude", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Explorer librement", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
      .click();
    const form = page.getByRole("dialog");
    await form.getByRole("button", { name: "Méthode", exact: true }).click();
    await form
      .getByRole("combobox", {
        name: "Liaison de la poutre aux appuis",
        exact: true,
      })
      .click();
    await page
      .getByRole("option", { name: "Poutre posée", exact: true })
      .click();
    await form.getByRole("button", { name: "Armatures", exact: true }).click();
    for (const side of ["gauche", "droit"]) {
      await form
        .getByRole("combobox", { name: `Ancrage ${side}`, exact: true })
        .click();
      await page
        .getByRole("option", { name: "Coude à 90°", exact: true })
        .click();
    }
    await form
      .getByRole("combobox", {
        name: "Diamètre des aciers de montage",
        exact: true,
      })
      .scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/${mode}-parameters.png` });
    await form
      .getByRole("combobox", { name: "Ancrage gauche", exact: true })
      .scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/${mode}-anchorage-settings.png` });
    await form
      .getByRole("button", { name: "Appliquer les paramètres", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
      .click();
    await expect(page.locator(".rc-workspace-status")).toContainText(
      "Calcul actualisé",
      { timeout: 120000 },
    );
    await page
      .getByRole("group", { name: "Affichage du modèle" })
      .getByRole("button", { name: "Armatures", exact: true })
      .click();
    await expect(page.getByTestId("rc-link-hooks")).toBeVisible();
    await page.screenshot({ path: `${dir}/${mode}.png` });
    await page
      .getByRole("button", { name: "Ouvrir les résultats", exact: true })
      .click();
    await expect(page.getByTestId("rc-results")).toContainText("2 HA10");
    await page.screenshot({ path: `${dir}/${mode}-results.png` });
    await page
      .getByRole("button", { name: "Revenir au schéma", exact: true })
      .click();
    if (!mobile) {
      const files = await page.evaluate(async () => {
        const workspace = JSON.parse(
          localStorage.getItem("structcalc.workspace.v1"),
        );
        const project = workspace.projects.find((p) => p.type === "beam-size");
        const { calculateRC } = await import("/src/lib/rc-engine.ts");
        const { rcPlans } = await import("/src/domain/rc/plans.ts");
        const { planDxf } = await import("/src/domain/rc/plan-dxf.ts");
        const { buildRCReport, rcReportSteps } =
          await import("/src/domain/rc/report.ts");
        const { generateReportPdf } = await import("/src/lib/report-pdf.ts");
        const result = await calculateRC(project.data);
        const generatedAt = new Date().toISOString();
        const plan = rcPlans(project.data, result, {
          project: project.name,
          author: "CaliSigma Structural",
          date: "04/12/2026",
        }).find((p) => p.number === "BA-A01");
        const pdf = await generateReportPdf(
          {
            project: project.name,
            type: "Poutre BA",
            author: "CaliSigma Structural",
            generatedAt,
            method: "EN 1992-1-1",
            sections: [
              {
                id: "plan",
                title: plan.title,
                detail: "full",
                blocks: [{ kind: "plan", plan }],
              },
            ],
          },
          true,
        );
        const note = buildRCReport(
          project,
          project.data,
          result,
          Object.fromEntries(rcReportSteps(false).map((s) => [s.id, "full"])),
          "CaliSigma Structural",
          generatedAt,
        );
        return {
          plan: Array.from(pdf),
          dxf: planDxf(plan),
          note: Array.from(await generateReportPdf(note)),
        };
      });
      writeFileSync(`${dir}/plan-anchorage.pdf`, new Uint8Array(files.plan));
      writeFileSync(`${dir}/plan-anchorage.dxf`, files.dxf);
      writeFileSync(`${dir}/beam-note.pdf`, new Uint8Array(files.note));
    }
    expect(errors).toEqual([]);
    await page.close();
    console.log("Captured", mode);
  }
} finally {
  await browser.close();
}
