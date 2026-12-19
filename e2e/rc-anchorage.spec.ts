import { test, expect } from "@playwright/test";
import { createStudy, parameters } from "./helpers";
import { readFileSync } from "node:fs";

test("beam bends and link hooks are configurable, checked and exported", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/beam-size");
  await createStudy(page, "Poutre B1 — ancrages");
  await parameters(page);
  const form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Méthode", exact: true }).click();
  await form
    .getByRole("combobox", {
      name: "Liaison de la poutre aux appuis",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Poutre posée", exact: true }).click();
  await form.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    form.getByRole("combobox", {
      name: "Diamètre des aciers de montage",
      exact: true,
    }),
  ).toContainText("Automatique");
  for (const side of ["gauche", "droit"]) {
    await form
      .getByRole("combobox", { name: `Ancrage ${side}`, exact: true })
      .click();
    await page
      .getByRole("option", { name: "Coude à 90°", exact: true })
      .click();
  }
  await form
    .getByRole("combobox", { name: "Crochets des cadres", exact: true })
    .click();
  await page
    .getByRole("option", { name: "135° — retours intérieurs", exact: true })
    .click();
  await form
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul actualisé",
    { timeout: 90000 },
  );
  await page
    .getByRole("group", { name: "Affichage du modèle" })
    .getByRole("button", { name: "Armatures", exact: true })
    .click();
  await expect(page.getByTestId("rc-longitudinal-anchors")).toBeVisible();
  await expect(page.getByTestId("rc-link-hooks")).toBeVisible();
  await expect(page.locator(".rc-section-drawing")).toContainText("2 HA10");
  if (test.info().project.name === "mobile") {
    const caption = await page
      .locator(".rc-section-drawing text")
      .filter({ hasText: /cnom/ })
      .boundingBox();
    const status = await page.locator(".rc-workspace-status").boundingBox();
    expect(caption!.y + caption!.height).toBeLessThan(status!.y - 4);
  }
  await page
    .getByRole("button", { name: "Ouvrir les résultats", exact: true })
    .click();
  const results = page.getByTestId("rc-results");
  await results.getByRole("button", { name: "Cadres", exact: true }).click();
  await expect(results.getByTestId("rc-link-detail")).toContainText(
    "135° · retours 5,0 cm",
  );
  await results
    .getByRole("button", { name: "Longitudinal", exact: true })
    .click();
  await results
    .getByText("Travée 1 — longueurs de principe", { exact: true })
    .click();
  await expect(results).toContainText("Coude 90°");
  await expect(results).toContainText("Mandrin (mm)");
  await page
    .getByRole("button", { name: "Revenir au schéma", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Exporter le plan de ferraillage",
      exact: true,
    })
    .click();
  const exp = page.getByRole("dialog");
  await exp
    .getByRole("button", { name: /^BA-B01 Travée 1 · plan de ferraillage$/ })
    .click();
  await expect(
    exp.getByLabel(
      "Toutes les planches dans le même PDF (dessins et nomenclatures)",
    ),
  ).toBeChecked();
  if (process.env.PLAN_REVIEW_CAPTURE)
    await page.screenshot({
      path: `${process.env.PLAN_REVIEW_CAPTURE}/ui-${test.info().project.name}.png`,
    });
  await exp
    .getByRole("radio", { name: "DXF · dessin modifiable", exact: true })
    .check();
  const downloading = page.waitForEvent("download");
  await exp.getByRole("button", { name: "Exporter DXF", exact: true }).click();
  const file = await downloading;
  expect(readFileSync((await file.path())!, "utf8")).toContain(
    "Mandrin intérieur",
  );
});
