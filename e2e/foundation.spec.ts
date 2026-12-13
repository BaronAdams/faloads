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
  "Justification externe du tassement total":
    "Étude géotechnique, tassement vérifié.",
  "Justification de la stabilité et des autres états limites":
    "Étude géotechnique, stabilité vérifiée.",
  "Justification des tassements différentiels et des rotations":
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
  for (const [label, value] of Object.entries(references))
    await fill(label, value);
  await apply();
  await run();
  await expect(
    results.getByText("Passage au BA autorisé pour les données étudiées."),
  ).toBeVisible();
  await results.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(results.getByText("As proposé", { exact: true })).toHaveCount(2);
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
    settings.getByLabel("Justification externe du tassement total", {
      exact: true,
    }),
  ).toHaveValue("");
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
  await settings.getByLabel("Type de fondation", { exact: true }).click();
  await page.getByRole("option", { name: /Filante sous mur/ }).click();
  await fill("Largeur B", "3");
  await settingsTab("Actions");
  await expect(
    settings.getByLabel("N ELU fondamental", { exact: true }),
  ).toHaveValue("0");
  await fill("N ELU fondamental", "140");
  await fill("N ELS caractéristique", "100");
  await fill("N ELS quasi-permanent", "87");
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
  for (const [label, value] of Object.entries(references).slice(1))
    await fill(label, value);
  await apply();
  await run();
  await expect(results.getByText("Total / seuil")).toBeVisible();
  await results.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(results.getByText("Sens B · par mètre")).toBeVisible();
  await expect(results.getByText("As proposé")).toHaveCount(1);
  await closeResults();
  await expect(
    page.getByTestId("playground").getByText("Plan · bande de 1 m"),
  ).toBeVisible();
  await expect(page.getByLabel("Coupe affichée")).toHaveCount(0);
});
