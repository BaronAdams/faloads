import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createStudy, parameters } from "./helpers";

test("BA service parameters persist and detailed PDF / Typst exports use the selected chapters", async ({
  page,
}) => {
  test.setTimeout(180000);
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/beam-size");
  await createStudy(page, "Justification BA détaillée");
  await parameters(page);
  const form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Matériaux", exact: true }).click();
  await form
    .getByLabel("Coefficient quasi permanent ψ2 de Q", { exact: true })
    .fill("0,4");
  await form.getByLabel("Coefficient de fluage φ", { exact: true }).fill("1,8");
  await form.getByLabel("Retrait libre εcs", { exact: true }).fill("250");
  await form.getByRole("button", { name: "Méthode", exact: true }).click();
  await form
    .getByRole("combobox", {
      name: "Liaison de la poutre aux appuis",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Poutre posée", exact: true }).click();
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
    .getByRole("button", { name: "Ouvrir les résultats", exact: true })
    .click();
  const result = page.getByTestId("rc-results");
  await result.getByRole("button", { name: "ELS", exact: true }).click();
  await expect(result).toContainText(
    "Ouverture des fissures sous combinaison quasi permanente",
  );
  await expect(result).toContainText("Maîtrise de déformation par L/d");
  await expect(result).toContainText("Flèche par intégration des courbures");
  await expect(result).toContainText("Finale QP");
  await expect(result).toContainText("φ = 1,8");
  await expect(result).toContainText("250,00 µm/m");
  await page
    .getByRole("button", { name: "Revenir au schéma", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog
      .getByRole("group", { name: "Détail · Vérifications ELS", exact: true })
      .getByRole("radio", { name: "Démarche complète", exact: true }),
  ).toBeChecked();
  await dialog
    .getByRole("button", { name: "Tout retirer", exact: true })
    .click();
  for (const name of ["Dimensionnement à l’ELU", "Vérifications ELS"]) {
    await dialog.getByRole("checkbox", { name, exact: false }).check();
    await expect(
      dialog
        .getByRole("group", { name: "Détail · " + name, exact: true })
        .getByRole("radio", { name: "Démarche complète", exact: true }),
    ).toBeChecked();
  }
  await dialog
    .getByRole("group", {
      name: "Détail · Dimensionnement à l’ELU",
      exact: true,
    })
    .getByRole("radio", { name: "Synthèse", exact: true })
    .check();
  await expect(
    dialog.getByText(
      "Les formules et leurs applications numériques ne seront pas incluses.",
      { exact: false },
    ),
  ).toBeVisible();
  await dialog
    .getByRole("button", {
      name: "Détailler le calcul des aciers",
      exact: true,
    })
    .click();
  await expect(
    dialog
      .getByRole("group", {
        name: "Détail · Dimensionnement à l’ELU",
        exact: true,
      })
      .getByRole("radio", { name: "Démarche complète", exact: true }),
  ).toBeChecked();
  const pdfEvent = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Générer le PDF", exact: true })
    .click();
  const pdf = await pdfEvent;
  expect(await pdf.failure()).toBeNull();
  expect(
    readFileSync((await pdf.path())!)
      .subarray(0, 5)
      .toString(),
  ).toBe("%PDF-");
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  const typstEvent = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Source Typst", exact: true })
    .click();
  const typst = await typstEvent;
  expect(await typst.failure()).toBeNull();
  expect(typst.suggestedFilename()).toMatch(/\.typ$/);
  const source = readFileSync((await typst.path())!, "utf8");
  expect(source).toContain("Application numérique");
  expect(source).toContain("calcul de la flèche par courbures");
  expect(source).toContain("après pose des cloisons");
  expect(source).toMatch(/fissuration/i);
  expect(source).toContain('font: "Arial"');
  expect(source).not.toContain("Dispositions constructives et plans");
  await page.reload();
  await parameters(page);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Matériaux", exact: true })
    .click();
  await expect(
    page.getByLabel("Coefficient quasi permanent ψ2 de Q", { exact: true }),
  ).toHaveValue("0,4");
  await expect(
    page.getByLabel("Coefficient de fluage φ", { exact: true }),
  ).toHaveValue("1,8");
  await expect(
    page.getByLabel("Retrait libre εcs", { exact: true }),
  ).toHaveValue("250");
});
