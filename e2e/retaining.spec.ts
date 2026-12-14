import { test, expect, type Page } from "@playwright/test";
import { createStudy } from "./helpers";
import { mkdirSync } from "node:fs";
const refs = [
  "Référence de qnet corrigé pour les combinaisons et le site",
  "Stabilité générale · référence de la justification en approche 3",
  "Rotations et déplacements différentiels · justification",
  "Tassement total · référence de la justification",
];
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/retaining");
  await createStudy(page, "Mur BA · vérification");
});
async function open(page: Page) {
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  return page.getByRole("dialog", {
    name: "Paramètres · mur de soutènement BA",
  });
}
async function run(page: Page) {
  await page
    .getByRole("button", { name: "Lancer le calcul", exact: true })
    .click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul actualisé",
    { timeout: 120000 },
  );
  return page.getByRole("dialog", {
    name: "Résultats · mur de soutènement BA",
  });
}
test("géotechnique préalable, calcul BA, annulation, péremption et persistance", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  let editor = await open(page);
  if (info.project.name === "mobile")
    await expect(editor).toHaveAttribute("data-editor-side", "bottom");
  else await expect(editor).toHaveClass(/desktop-detail-dialog/);
  await editor.getByRole("button", { name: "Actions", exact: true }).click();
  await editor.getByLabel("Surcharge permanente g", { exact: true }).fill("2");
  await editor.getByRole("button", { name: "Terrain", exact: true }).click();
  await editor
    .getByLabel("Résistance nette caractéristique qnet corrigée", {
      exact: true,
    })
    .fill("600");
  await editor.getByLabel("Pente arrière β", { exact: true }).fill("7");
  for (const ref of refs)
    await editor
      .getByLabel(ref, { exact: true })
      .fill("Exemple synthétique · justification supposée, aucun site réel");
  mkdirSync(".impeccable/review/retaining", { recursive: true });
  await page.screenshot({
    path: `.impeccable/review/retaining/${info.project.name}-parameters.png`,
    animations: "disabled",
    fullPage: true,
  });
  await editor
    .getByRole("button", { name: "Appliquer les paramètres" })
    .click();
  let results = await run(page);
  await expect(results).toContainText("Contrôles calculés vérifiés");
  await expect(
    results.getByText("Voile · z = 0 m · Vérifié", { exact: true }),
  ).toBeVisible();
  await results.getByText("Voile · z = 0 m · Vérifié", { exact: true }).click();
  await expect(results).toContainText("Armatures principales");
  await page.screenshot({
    path: `.impeccable/review/retaining/${info.project.name}-results.png`,
    animations: "disabled",
    fullPage: true,
  });
  await results.getByRole("button", { name: "Fermer les résultats" }).click();
  await expect(
    page.getByRole("region", {
      name: "Coupe du mur, terrain en pente et surcharges",
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Modèle mécanique", exact: true })
    .click();
  await expect(page.getByRole("application")).toContainText("Modèle mécanique");
  await page.getByLabel("Combinaison affichée", { exact: true }).click();
  await page.getByRole("option", { name: "ELU 16", exact: true }).click();
  await expect(page.getByRole("application")).toContainText(
    "Modèle mécanique · ELU 16",
  );
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul actualisé",
  );
  await page.screenshot({
    path: `.impeccable/review/retaining/${info.project.name}-mechanical.png`,
    animations: "disabled",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Géométrie du mur", exact: true })
    .click();
  await page.screenshot({
    path: `.impeccable/review/retaining/${info.project.name}.png`,
    animations: "disabled",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  editor = await open(page);
  await editor
    .getByLabel("Hauteur retenue H · au-dessus de la semelle", { exact: true })
    .fill("4");
  await editor.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul actualisé",
  );
  editor = await open(page);
  await editor
    .getByLabel("Hauteur retenue H · au-dessus de la semelle", { exact: true })
    .fill("3.4");
  await editor.getByRole("button", { name: "Terrain", exact: true }).click();
  await expect(editor.getByLabel(refs[0], { exact: true })).toHaveValue("");
  await editor
    .getByRole("button", { name: "Appliquer les paramètres" })
    .click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul non actualisé",
  );
  results = await run(page);
  await expect(results).toContainText("Le calcul BA est suspendu");
  await expect(results).not.toContainText("Armatures principales");
  await results.getByRole("button", { name: "Fermer les résultats" }).click();
  await page.reload();
  editor = await open(page);
  await expect(
    editor.getByLabel("Hauteur retenue H · au-dessus de la semelle", {
      exact: true,
    }),
  ).toHaveValue("3,4");
});
test("quatre types et validation de la pente", async ({ page }) => {
  const editor = await open(page);
  await editor.getByLabel("Type de mur", { exact: true }).click();
  await page.getByRole("option", { name: "Mur en L", exact: true }).click();
  await expect(
    editor.getByLabel("Patin · côté aval", { exact: true }),
  ).toHaveCount(0);
  await editor.getByLabel("Type de mur", { exact: true }).click();
  await page
    .getByRole("option", { name: "Mur avec contreforts", exact: true })
    .click();
  await expect(
    editor.getByLabel("Entraxe des contreforts", { exact: true }),
  ).toBeVisible();
  await editor.getByLabel("Type de mur", { exact: true }).click();
  await page
    .getByRole("option", { name: "Mur poids en BA", exact: true })
    .click();
  await expect(
    editor.getByLabel("Épaisseur du voile en tête", { exact: true }),
  ).toBeVisible();
  await editor.getByRole("button", { name: "Terrain", exact: true }).click();
  await editor.getByLabel("Pente arrière β", { exact: true }).fill("35");
  await editor
    .getByRole("button", { name: "Appliquer les paramètres" })
    .click();
  await expect(editor).toContainText(
    "La pente β doit rester strictement inférieure",
  );
});
