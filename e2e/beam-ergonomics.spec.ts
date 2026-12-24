import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createStudy, parameters } from "./helpers";

async function start(page: Page, type = "beam-size") {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto(`/#/new/${type}`);
  await createStudy(page, "Poutre — paramètres et exports");
}
async function capture(page: Page, name: string) {
  if (!process.env.BEAM_REVIEW_OUT) return;
  mkdirSync(process.env.BEAM_REVIEW_OUT, { recursive: true });
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await page.screenshot({
    path: `${process.env.BEAM_REVIEW_OUT}/${test.info().project.name}-${name}.png`,
    animations: "disabled",
  });
}

test("beam geometry shortcut, section selection, durability and input tooltips persist", async ({
  page,
}) => {
  test.setTimeout(120000);
  await start(page);
  const definition = page
    .locator(".ribbon-group")
    .filter({ has: page.getByText("Définition", { exact: true }) });
  await expect(
    page.getByRole("button", { name: /Notes? et plans/, exact: true }),
  ).toHaveCount(0);
  await definition
    .getByRole("button", { name: "Géométrie", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("button", { name: "Géométrie", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const preset = dialog.getByRole("combobox", {
    name: "Appliquer une section",
    exact: true,
  });
  const auto = dialog.getByRole("checkbox", {
    name: "Prédimensionner automatiquement",
    exact: true,
  });
  expect((await auto.boundingBox())!.y).toBeLessThan(
    (await preset.boundingBox())!.y,
  );
  await preset.click();
  await page
    .getByRole("option", { name: "Poutre 30 × 50", exact: true })
    .click();
  await expect(preset).toContainText("Poutre 30 × 50");
  await expect(
    dialog.getByLabel("Largeur de l’âme bw", { exact: true }),
  ).toHaveValue("30");
  await expect(
    dialog.getByLabel("Hauteur totale h", { exact: true }),
  ).toHaveValue("50");
  await capture(page, "geometry");
  await auto.check();
  await expect(preset).toBeDisabled();
  await expect(preset).toContainText("Section personnalisée");
  await expect(
    dialog.getByLabel("Hauteur totale h", { exact: true }),
  ).toHaveAttribute("readonly", "");
  await auto.uncheck();
  await preset.click();
  await page
    .getByRole("option", { name: "Poutre 30 × 50", exact: true })
    .click();
  const width = dialog.getByLabel("Largeur de l’âme bw", { exact: true });
  const height = dialog.getByLabel("Hauteur totale h", { exact: true });
  await expect(height).toHaveValue("50");
  const distance =
    (await height.boundingBox())!.y - (await width.boundingBox())!.y;
  await width.fill("0");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "entre 10 et 200",
  );
  expect(
    (await height.boundingBox())!.y - (await width.boundingBox())!.y,
  ).toBeCloseTo(distance, 3);
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect(dialog).toBeVisible();
  await capture(page, "input-error");
  await width.fill("30");
  await expect(page.locator(".field-validation-tooltip")).toHaveCount(0);
  // A manual dimension returns to Custom; explicitly choosing a preset restores its name.
  await expect(preset).toContainText("Section personnalisée");
  await preset.click();
  await page
    .getByRole("option", { name: "Poutre 30 × 50", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Matériaux", exact: true }).click();
  const exposure = dialog.getByRole("combobox", {
    name: "Classe d’exposition",
    exact: true,
  });
  const structural = dialog.getByRole("combobox", {
    name: "Classe structurale",
    exact: true,
  });
  await expect(exposure).toContainText("XC1");
  await expect(structural).toContainText("S4");
  await exposure.click();
  await page.getByRole("option", { name: "XD2", exact: true }).click();
  await structural.click();
  await page.getByRole("option", { name: "S3", exact: true }).click();
  await capture(page, "materials-dark");
  if (test.info().project.name === "desktop") {
    await page.evaluate(() =>
      document.documentElement.classList.remove("dark"),
    );
    await page.setViewportSize({ width: 1024, height: 768 });
    await capture(page, "materials-tablet-light");
  }
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await page.reload();
  await parameters(page);
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("combobox", {
      name: "Appliquer une section",
      exact: true,
    }),
  ).toContainText("Poutre 30 × 50");
  await dialog.getByRole("button", { name: "Matériaux", exact: true }).click();
  await expect(
    dialog.getByRole("combobox", { name: "Classe d’exposition", exact: true }),
  ).toContainText("XD2");
  await expect(
    dialog.getByRole("combobox", { name: "Classe structurale", exact: true }),
  ).toContainText("S3");
  await dialog
    .getByRole("combobox", { name: "Classe structurale", exact: true })
    .click();
  await page.getByRole("option", { name: "S6", exact: true }).click();
  await dialog.getByRole("button", { name: "Annuler", exact: true }).click();
  await parameters(page);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Matériaux", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("combobox", { name: "Classe structurale", exact: true }),
  ).toContainText("S3");
});

test("beam cross-field and specialized input errors use anchored tooltips", async ({
  page,
}) => {
  test.setTimeout(90000);
  await start(page);
  await parameters(page);
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Section en T", exact: true })
    .click();
  const flange = dialog.getByLabel("Largeur efficace beff", { exact: true });
  await flange.fill("15");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "supérieure ou égale à bw",
  );
  await flange.fill("100");
  const thickness = dialog.getByLabel("Épaisseur du hourdis hf", {
    exact: true,
  });
  await thickness.fill("60");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "inférieure à h",
  );
  await thickness.fill("15");
  await dialog
    .getByRole("combobox", { name: "Calcul de d", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Valeur initiale imposée", exact: true })
    .click();
  const depth = dialog.getByLabel("Hauteur utile initiale d", { exact: true });
  await depth.fill("0,6");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "inférieure à h",
  );
  await depth.fill("0,5");
  await expect(page.locator(".field-validation-tooltip")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Matériaux", exact: true }).click();
  const modulus = dialog.getByLabel("Module Ecm (0 = relation EC2)", {
    exact: true,
  });
  await modulus.fill("100");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "5 000 et 60 000 MPa",
  );
  await modulus.fill("0");
  const divisor = dialog.getByLabel("Diviseur de la limite L/n", {
    exact: true,
  });
  await divisor.fill("250,5");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "nombre entier",
  );
  await divisor.fill("250");
  await dialog.getByRole("button", { name: "Armatures", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Contraintes de disposition", exact: true })
    .click();
  const count = dialog.getByLabel("Barres par lit au maximum", { exact: true });
  await count.fill("1");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "nombre entier de 2 à 24",
  );
  await count.fill("2,5");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "nombre entier de 2 à 24",
  );
  await count.fill("0");
  await dialog.getByRole("button", { name: "Torsion", exact: true }).click();
  await dialog
    .getByRole("checkbox", {
      name: "Prendre en compte la torsion",
      exact: true,
    })
    .check();
  await dialog
    .getByRole("combobox", { name: "Nature de la torsion", exact: true })
    .click();
  await page
    .getByRole("option", {
      name: "Torsion de compatibilité justifiée",
      exact: true,
    })
    .click();
  const reference = dialog.getByLabel("Référence de l’analyse globale", {
    exact: true,
  });
  await reference.fill("   ");
  await expect(page.locator(".field-validation-tooltip")).toContainText(
    "Renseignez la référence",
  );
  await reference.fill("Analyse globale AG-01");
  await expect(page.locator(".field-validation-tooltip")).toHaveCount(0);
});

for (const type of [
  "beam-size",
  "column",
  "wall",
  "footing",
  "retaining",
  "tie",
]) {
  test(`${type}: report export offers a PDF without developer source formats`, async ({
    page,
  }) => {
    await start(page, type);
    await page
      .getByRole("button", { name: "Préparer la note de calcul", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("button", { name: "Générer le PDF", exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /Typst|LaTeX|TikZ/i }),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("radio", { name: /Typst|LaTeX|TikZ/i }),
    ).toHaveCount(0);
  });
}
