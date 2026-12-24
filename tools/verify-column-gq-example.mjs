/** Exercise the actual UI/worker/report export, retaining the user's input and result. */
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { seedTestArial } from "./test-arial.mjs";
const out = resolve(process.env.COLUMN_REVIEW_OUT || "work/audit/column-gq");
mkdirSync(out, { recursive: true });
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
  await page.addInitScript(() => {
    const Original = window.Worker;
    window.Worker = class extends Original {
      constructor(url, options) {
        super(url, options);
        this.addEventListener("message", (e) => {
          if (e.data?.result?.kind === "rc-column")
            window.__columnResult = e.data.result;
        });
      }
    };
  });
  await page.goto("http://127.0.0.1:1420");
  await seedTestArial(page);
  await page
    .getByRole("button", { name: "Passer la présentation", exact: true })
    .click();
  await page.goto("http://127.0.0.1:1420/#/new/column");
  await page
    .getByLabel("Nom du projet", { exact: true })
    .fill("PC-210 — Poteau entre deux planchers (G, poids propre inclus)");
  await page
    .getByRole("button", { name: "Créer l’étude", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Explorer librement", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Actions", exact: true }).click();
  await dialog.getByLabel("Charge permanente G", { exact: true }).fill("1390");
  await dialog
    .getByLabel("Charge d’exploitation Q", { exact: true })
    .fill("1000");
  await dialog
    .getByRole("checkbox", {
      name: "Ajouter le poids propre s’il n’est pas déjà dans G",
      exact: true,
    })
    .uncheck();
  await dialog.getByRole("button", { name: "Géométrie", exact: true }).click();
  await dialog.getByLabel("Hauteur libre l", { exact: true }).fill("2.10");
  await dialog
    .getByRole("combobox", { name: "Définition de l₀", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Poteau entre 2 planchers", exact: true })
    .click();
  await expect(
    dialog.getByRole("checkbox", {
      name: "Structure contreventée",
      exact: true,
    }),
  ).toBeChecked();
  await dialog
    .getByRole("checkbox", {
      name: "Prédimensionner automatiquement",
      exact: true,
    })
    .check();
  const b = dialog.getByLabel("Largeur b", { exact: true });
  await expect(b).toHaveValue("45");
  await expect(b).toHaveAttribute("readonly", "");
  await expect(
    dialog.getByLabel("Hauteur h — plan y", { exact: true }),
  ).toHaveValue("45");
  await dialog.locator(".rc-length-sketch").scrollIntoViewIfNeeded();
  await page.screenshot({ path: out + "/desktop-floors.png" });
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1"))
            .projects[0].data.section.b_cm,
      ),
    )
    .toBe(45);
  const model = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("structcalc.workspace.v1")).projects[0]
        .data,
  );
  expect(model.materials.steelClass).toBe("B");
  expect(model.geometry.k1).toBe(0.1);
  expect(model.geometry.k2).toBe(0.1);
  writeFileSync(out + "/PC-210.json", JSON.stringify(model, null, 2) + "\n");
  await page
    .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul actualisé",
    { timeout: 120000 },
  );
  const result = await page.evaluate(() => window.__columnResult);
  if (!result) throw Error("The UI worker result was not recorded.");
  writeFileSync(
    out + "/PC-210-resultat.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  await page.screenshot({ path: out + "/desktop-example-cage.png" });
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  const report = page.getByRole("dialog");
  await report
    .getByText("Informations de la note et cartouche des plans", {
      exact: true,
    })
    .click();
  await report
    .getByLabel("Repère de l’élément", { exact: true })
    .fill("PC-210");
  await report
    .getByLabel("Intitulé de l’affaire", { exact: true })
    .fill("Poteau 2,10 m — G 1390 kN (poids propre inclus), Q 1000 kN");
  await report
    .getByLabel("Bureau d’études / organisme", { exact: true })
    .fill("Exemple CaliSigma Structural");
  const download = page.waitForEvent("download", { timeout: 180000 });
  await report
    .getByRole("button", { name: "Générer le PDF", exact: true })
    .click();
  const file = await download;
  await file.saveAs(out + "/PC-210-note-de-calcul.pdf");
  expect(await file.failure()).toBeNull();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1"))
            .projects[0].data.documentation?.reference,
      ),
    )
    .toBe("PC-210");
  writeFileSync(
    out + "/PC-210.json",
    JSON.stringify(
      await page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1"))
            .projects[0].data,
      ),
      null,
      2,
    ) + "\n",
  );
  expect(errors).toEqual([]);
  console.log(
    JSON.stringify(
      {
        section: model.section,
        NEd: result.combinations[0].N_base_kN,
        stage: result.final_stage,
        steel: result.reinforcement.layout,
        transverse: result.reinforcement.transverse,
        checks: result.checks,
        all_ok: result.all_ok,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
