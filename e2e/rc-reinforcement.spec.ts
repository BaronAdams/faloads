import { test, expect } from "@playwright/test";
import { createStudy, parameters } from "./helpers";

test("beam bar preferences generate real mixed reinforcement and metric units on desktop and mobile", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/beam-size");
  await createStudy(page, "Armatures optimisées");
  await parameters(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Méthode", exact: true }).click();
  await dialog
    .getByRole("combobox", {
      name: "Liaison de la poutre aux appuis",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Poutre posée", exact: true }).click();
  await dialog.getByRole("button", { name: "Actions", exact: true }).click();
  await dialog.getByLabel("Charge G — travée 1", { exact: true }).fill("40");
  await dialog.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    dialog.getByRole("combobox", {
      name: "Diamètre des aciers de montage",
      exact: true,
    }),
  ).toContainText("Automatique");
  await dialog
    .getByRole("combobox", { name: "Choix des diamètres", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Diamètres autorisés", exact: true })
    .click();
  const allowed = dialog.getByRole("group", {
    name: "Diamètres longitudinaux autorisés",
  });
  for (const phi of [8, 10, 12, 14, 16, 32])
    await allowed
      .getByRole("checkbox", { name: `HA${phi}`, exact: true })
      .uncheck();
  await dialog
    .getByRole("combobox", {
      name: "Diamètre des aciers de montage",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "HA10", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul actualisé",
    { timeout: 90000 },
  );
  await expect(page.locator(".rc-section-drawing")).toContainText("HA20");
  await expect(page.locator(".rc-section-drawing")).toContainText("HA25");
  await expect(page.locator(".rc-section-drawing")).toContainText("HA10");
  await page
    .getByRole("button", { name: "Ouvrir les résultats", exact: true })
    .click();
  const results = page.getByTestId("rc-results");
  await expect(results).toContainText("As calculé · travée 1");
  await expect(results).toContainText("As réel · travée 1");
  await results
    .getByRole("button", { name: "Longitudinal", exact: true })
    .click();
  await results
    .getByText("Travée 1 — détail de section", { exact: true })
    .click();
  await expect(results).toContainText("d retenu / réel (m)");
  await expect(results).toContainText("Bras de levier z (m)");
  await expect(results).toContainText("Nomenclature du montage");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    )
    .toBe(true);
  // An old project must preserve the first additional diameter the user checks.
  await page.evaluate(() => {
    const w = JSON.parse(localStorage.getItem("structcalc.workspace.v1")!);
    const d = w.projects[0].data.detailing;
    delete d.bar_selection;
    delete d.allowed_diameters;
    localStorage.setItem("structcalc.workspace.v1", JSON.stringify(w));
  });
  await page.reload();
  await parameters(page);
  await dialog.getByRole("button", { name: "Armatures", exact: true }).click();
  await dialog
    .getByRole("group", { name: "Diamètres longitudinaux autorisés" })
    .getByRole("checkbox", { name: "HA12", exact: true })
    .check();
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
            .projects[0].data.detailing.allowed_diameters,
      ),
    )
    .toEqual([12, 16]);
});
