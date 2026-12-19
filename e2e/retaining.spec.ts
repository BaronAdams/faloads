import { test, expect, type Page } from "@playwright/test";
import { createStudy } from "./helpers";
import { mkdirSync } from "node:fs";
const refs = [
  "Résistance qnet corrigée confirmée pour ce site",
  "Stabilité générale justifiée en approche 3",
  "Rotations et déplacements différentiels justifiés",
  "Tassement total justifié séparément",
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
  for (const ref of refs) await editor.getByLabel(ref, { exact: true }).check();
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
  await expect(results).toContainText("Sections calculées vérifiées");
  await expect(
    results.getByRole("button", { name: "Synthèse", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await results
    .getByRole("button", { name: "Géotechnique", exact: true })
    .click();
  await expect(results).toContainText("Contrôles géotechniques déterminants");
  await expect(results.locator(".rc-result-status.pass").first()).toBeVisible();
  await page.screenshot({
    path: `.impeccable/review/retaining/${info.project.name}-geo-v2.png`,
    animations: "disabled",
  });
  await results
    .getByRole("button", { name: "Ferraillage BA", exact: true })
    .click();
  await expect(results).toContainText("Armatures principales");
  await expect(
    results.getByRole("heading", { name: "Voile · z = 0 m", exact: true }),
  ).toBeVisible();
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
  await expect(editor.getByLabel(refs[0], { exact: true })).not.toBeChecked();
  await editor
    .getByRole("button", { name: "Appliquer les paramètres" })
    .click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul non actualisé",
  );
  results = await run(page);
  await expect(results).toContainText("Suspendu : compléter la géotechnique");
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
  await editor.getByRole("radio", { name: "Mur en L", exact: true }).click();
  await page.screenshot({
    path: ".impeccable/review/retaining/geometry-choices.png",
    animations: "disabled",
  });
  await expect(
    editor.getByLabel("Patin · côté aval", { exact: true }),
  ).toHaveCount(0);
  await editor
    .getByRole("radio", { name: "Mur avec contreforts", exact: true })
    .click();
  await expect(
    editor.getByLabel("Entraxe des contreforts", { exact: true }),
  ).toBeVisible();
  await editor
    .getByRole("radio", { name: "Mur poids en BA", exact: true })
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

test("plot et cartouche : saisie numérique, annulation et persistance desktop/mobile", async ({
  page,
}, info) => {
  let editor = await open(page);
  await editor.getByRole("button", { name: "Armatures", exact: true }).click();
  await editor.getByLabel("Longueur du plot", { exact: true }).fill("5.5");
  await editor
    .getByLabel("Longueur commerciale des barres", { exact: true })
    .fill("9");
  await editor
    .getByLabel("Classe d’exposition du plan", { exact: true })
    .click();
  await page.getByRole("option", { name: "XC4", exact: true }).click();
  await editor
    .getByRole("switch", {
      name: "Enrobage validé pour l’exposition et le support",
    })
    .check();
  await editor.getByText("Cartouche du plan", { exact: true }).click();
  await editor
    .getByLabel("Maître d’ouvrage", { exact: true })
    .fill("Commune démo");
  await editor.getByLabel("Numéro du plan", { exact: true }).fill("MS-TEST-01");
  await editor
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await page.reload();
  editor = await open(page);
  await editor.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    editor.getByLabel("Longueur du plot", { exact: true }),
  ).toHaveValue(/^5[,.]5$/);
  await expect(
    editor.getByLabel("Longueur commerciale des barres", { exact: true }),
  ).toHaveValue("9");
  await expect(
    editor.getByRole("switch", {
      name: "Enrobage validé pour l’exposition et le support",
    }),
  ).toBeChecked();
  const out = process.env.RETAINING_PLAN_UI_EVIDENCE;
  if (out) {
    await editor
      .getByLabel("Longueur du plot", { exact: true })
      .scrollIntoViewIfNeeded();
    mkdirSync(out, { recursive: true });
    await page.screenshot({
      path: `${out}/${info.project.name}-plot.png`,
      animations: "disabled",
    });
  }
  await editor.getByText("Cartouche du plan", { exact: true }).click();
  await expect(
    editor.getByLabel("Maître d’ouvrage", { exact: true }),
  ).toHaveValue("Commune démo");
  await expect(
    editor.getByLabel("Numéro du plan", { exact: true }),
  ).toHaveValue("MS-TEST-01");
  if (out) {
    await editor
      .getByLabel("Maître d’ouvrage", { exact: true })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${out}/${info.project.name}-title.png`,
      animations: "disabled",
    });
  }
  await editor.getByLabel("Longueur du plot", { exact: true }).fill("4");
  await editor.getByRole("button", { name: "Annuler", exact: true }).click();
  editor = await open(page);
  await editor.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    editor.getByLabel("Longueur du plot", { exact: true }),
  ).toHaveValue(/^5[,.]5$/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});
