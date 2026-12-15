import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { createStudy } from "./helpers";

function footing(page: Page) {
  const settings = page.getByRole("dialog", {
    name: "Paramètres · semelle BA",
  });
  const results = page.getByRole("dialog", { name: "Résultats · semelle BA" });
  const settingsTab = (name: string) =>
    settings.getByRole("button", { name, exact: true }).click();
  const fill = (label: string, value: string) =>
    settings.getByLabel(label, { exact: true }).fill(value);
  return {
    settings,
    results,
    settingsTab,
    fill,
    async open(tab: string) {
      await page
        .getByRole("button", { name: "Paramètres", exact: true })
        .click();
      await settingsTab(tab);
    },
    apply: () =>
      settings
        .getByRole("button", { name: "Appliquer les paramètres" })
        .click(),
    cancel: () =>
      settings.getByRole("button", { name: "Annuler", exact: true }).click(),
    run: () =>
      page
        .getByRole("button", { name: "Lancer le calcul", exact: true })
        .click(),
    closeResults: () =>
      results.getByRole("button", { name: "Fermer les résultats" }).click(),
  };
}

const references = {
  "Tassement total justifié séparément":
    "Étude géotechnique, tassement vérifié.",
  "Stabilité générale et autres états limites justifiés":
    "Étude géotechnique, stabilité vérifiée.",
  "Tassements différentiels et rotations justifiés":
    "Étude géotechnique, déplacements vérifiés.",
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/footing");
  await createStudy(page);
});

test("Semelle · atelier BA, paramètres, résultats et péremption", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  const { settings, results, fill, open, apply, cancel, run, closeResults } =
    footing(page);
  await expect(page.getByTestId("app-shell")).toHaveClass(
    /project-workbench-shell/,
  );
  await expect(page.getByTestId("project-workbench-header")).toBeVisible();
  await expect(
    page.getByTestId("playground").getByText("Vue en plan"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Augmenter le zoom" }).click();
  await expect(page.getByTestId("zoom-level")).toHaveText("120 %");
  await page.getByRole("button", { name: "Recentrer" }).click();
  await run();
  await expect(results.getByText("Calcul BA suspendu.")).toBeVisible();
  await expect(results).toHaveAttribute(
    "data-editor-side",
    testInfo.project.name === "mobile" ? "bottom" : "right",
  );
  await closeResults();

  await open("Terrain");
  if (testInfo.project.name === "mobile") {
    await expect(settings).toHaveAttribute("data-editor-side", "bottom");
  } else {
    await expect(settings).toHaveClass(/desktop-detail-dialog/);
  }
  await fill("Résistance nette qnet", "800");
  await cancel();
  await open("Terrain");
  await expect(
    settings.getByLabel("Résistance nette qnet", { exact: true }),
  ).toHaveValue("0");
  await fill("Résistance nette qnet", "800");
  await apply();
  await expect(
    page.getByText("Calcul non actualisé", { exact: true }),
  ).toBeVisible();
  await run();
  await expect(results.getByText("Calcul BA suspendu.")).toBeVisible();
  await closeResults();

  await open("Terrain");
  for (const label of Object.keys(references))
    await settings.getByLabel(label, { exact: true }).check();
  await apply();
  await run();
  await expect(
    results.getByText("Passage au BA autorisé pour les données étudiées."),
  ).toBeVisible();
  await results
    .getByRole("button", { name: "Ferraillage BA", exact: true })
    .click();
  await expect(
    results.getByRole("columnheader", { name: "Section réelle" }),
  ).toBeVisible();
  await results
    .getByRole("button", { name: "Détail des armatures · sens B", exact: true })
    .click();
  await expect(results.getByText("As proposé", { exact: true })).toHaveCount(1);
  await closeResults();
  const views = page.getByRole("group", { name: "Vues de la semelle" });
  await views.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    page.getByTestId("playground").getByText(/HA12 ·/),
  ).toBeVisible();
  await page.getByLabel("Coupe affichée").selectOption("1");
  await expect(
    page.getByTestId("playground").getByText("Coupe B–B"),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1);

  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Préparer la note de calcul",
  });
  await expect(dialog.getByRole("checkbox")).toHaveCount(7);
  for (const radio of await dialog
    .getByRole("radio", { name: "Démarche complète" })
    .all())
    await radio.check();
  const downloaded = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Générer le PDF" }).click();
  const file = await downloaded;
  const bytes = await readFile((await file.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(bytes.length).toBeGreaterThan(10000);
  await page.reload();
  await open("Terrain");
  await expect(
    settings.getByLabel("Résistance nette qnet", { exact: true }),
  ).toHaveValue("800");
  await fill("Résistance nette qnet", "50");
  await expect(
    settings.getByLabel("Tassement total justifié séparément", {
      exact: true,
    }),
  ).not.toBeChecked();
  await apply();
  await expect(
    views.getByRole("button", { name: "Armatures", exact: true }),
  ).toBeDisabled();
  await run();
  await expect(results.getByText(/Portance insuffisante/)).toBeVisible();
});

test("Filante · changement d’unités et tassement Ménard", async ({ page }) => {
  const {
    settings,
    settingsTab,
    open,
    apply,
    fill,
    run,
    results,
    closeResults,
  } = footing(page);
  await open("Géométrie");
  await settings.getByRole("radio", { name: /Filante sous mur/ }).click();
  await fill("Largeur B", "3");
  await settingsTab("Actions");
  await expect(
    settings.getByLabel("Charge permanente G", { exact: true }),
  ).toHaveValue("0");
  await fill("Charge permanente G", "60");
  await fill("Charge d’exploitation Q", "40");
  await fill("Coefficient quasi-permanent ψ₂", "0.675");
  await settingsTab("Terrain");
  await settings
    .getByLabel("Tassement à l’ELS quasi-permanent", { exact: true })
    .click();
  await page.getByRole("option", { name: /Méthode pressiométrique/ }).click();
  for (const [label, value] of Object.entries({
    "Résistance nette qnet": 640,
    "Longueur réelle": 15,
    "Contrainte effective avant travaux": 16,
    "Module Ec": 6,
    "Module Ed": 9,
    "Coefficient α": 0.5,
    "Tassement admissible": 10,
  }))
    await fill(label, String(value));
  for (const label of Object.keys(references).slice(1))
    await settings.getByLabel(label, { exact: true }).check();
  await apply();
  await run();
  await expect(results.getByText("Total / seuil")).toBeVisible();
  await results
    .getByRole("button", { name: "Ferraillage BA", exact: true })
    .click();
  await results
    .getByRole("button", { name: "Détail des armatures · sens B", exact: true })
    .click();
  await expect(results.getByText("Sens B · par mètre")).toBeVisible();
  await expect(results.getByText("As proposé")).toHaveCount(1);
  await closeResults();
  await expect(
    page.getByTestId("playground").getByText("Plan · bande de 1 m"),
  ).toBeVisible();
  await expect(page.getByLabel("Coupe affichée")).toHaveCount(0);
});

test("G/Q et excentricité : figures lisibles et confirmations invalidées", async ({
  page,
}, info) => {
  const {
    settings,
    settingsTab,
    open,
    fill,
    apply,
    run,
    results,
    closeResults,
  } = footing(page);
  await open("Géométrie");
  await expect(
    settings.getByRole("radio", { name: "Isolée sous poteau", exact: true }),
  ).toBeChecked();
  await page.screenshot({
    path: `.impeccable/review/foundation-${info.project.name}-geometry.png`,
    animations: "disabled",
  });
  await settingsTab("Actions");
  await expect(
    settings.getByLabel("N ELU fondamental", { exact: true }),
  ).toHaveCount(0);
  await fill("Charge permanente G", "500");
  await fill("Charge d’exploitation Q", "200");
  await settings
    .getByText("Moments et efforts horizontaux · géotechnique seule", {
      exact: true,
    })
    .click();
  await fill("Moment permanent MG", "50");
  await expect(settings.locator(".foundation-eccentricity")).toContainText(
    "vers +B",
  );
  await fill("Moment permanent MG", "-50");
  await expect(settings.locator(".foundation-eccentricity")).toContainText(
    "vers −B",
  );
  await page.screenshot({
    path: `.impeccable/review/foundation-${info.project.name}-eccentricity.png`,
    animations: "disabled",
  });
  await fill("Moment permanent MG", "0");
  await expect(
    settings.getByLabel("Moment d’exploitation MQ", { exact: true }),
  ).toBeVisible();
  await settingsTab("Terrain");
  await fill("Résistance nette qnet", "800");
  for (const label of Object.keys(references))
    await settings.getByLabel(label, { exact: true }).check();
  await settingsTab("Actions");
  await fill("Charge d’exploitation Q", "220");
  await settingsTab("Terrain");
  for (const label of Object.keys(references))
    await expect(settings.getByLabel(label, { exact: true })).not.toBeChecked();
  for (const label of Object.keys(references))
    await settings.getByLabel(label, { exact: true }).check();
  await apply();
  await run();
  const status = results.locator(".rc-result-status.pass").first();
  await expect(status).toHaveText("Vérifié");
  await expect(status.locator("svg")).toHaveCount(1);
  await expect(status).toHaveCSS("color", "rgb(115, 213, 170)");
  await page.screenshot({
    path: `.impeccable/review/foundation-${info.project.name}-results.png`,
    animations: "disabled",
  });
  await results
    .getByRole("button", { name: "Contrôles Béton Armé", exact: true })
    .click();
  await expect(results).toContainText("Contrôles du béton armé");
  await expect(results.locator(".rc-result-status.pass").first()).toBeVisible();
  await closeResults();
});

test("Ancienne semelle : efforts conservés et conversion G/Q explicite", async ({
  page,
}) => {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1") ?? "{}")
            .projects?.length ?? 0,
      ),
    )
    .toBeGreaterThan(0);
  await page.evaluate(() => {
    const key = "structcalc.workspace.v1",
      workspace = JSON.parse(localStorage.getItem(key)!);
    const f = workspace.projects[0].data.foundation;
    delete f.actions;
    Object.assign(f, { ultimate: 701, service: 501, sustained: 401 });
    localStorage.setItem(key, JSON.stringify(workspace));
  });
  await page.reload();
  const { settings, open, fill, apply } = footing(page);
  await open("Actions");
  await expect(
    settings.getByLabel("N ELU fondamental", { exact: true }),
  ).toHaveValue("701");
  await expect(
    settings.getByLabel("Charge permanente G", { exact: true }),
  ).toHaveCount(0);
  await settings
    .getByRole("button", { name: "Passer à la saisie G / Q", exact: true })
    .click();
  await expect(
    settings.getByLabel("Charge permanente G", { exact: true }),
  ).toHaveValue("0");
  await fill("Charge permanente G", "200");
  await fill("Charge d’exploitation Q", "100");
  await apply();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
            .projects[0].data.foundation.ultimate,
      ),
    )
    .toBe(420);
  await page.reload();
  await open("Actions");
  await expect(
    settings.getByLabel("Charge permanente G", { exact: true }),
  ).toHaveValue("200");
});
