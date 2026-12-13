import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { createStudy } from "./helpers";
test("Semelle · sol avant BA et péremption", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/footing");
  await createStudy(page);
  const calculate = page.getByRole("button", { name: "Calculer la semelle" });
  await calculate.click();
  await expect(page.getByText("Calcul BA suspendu.")).toBeVisible();
  const net = page.getByLabel("Résistance nette qnet", { exact: true });
  await net.fill("800");
  await calculate.click();
  await expect(page.getByText("Calcul BA suspendu.")).toBeVisible();
  await page
    .getByLabel("Justification externe du tassement total", { exact: true })
    .fill("Étude géotechnique, tassement vérifié.");
  await page
    .getByLabel("Justification de la stabilité et des autres états limites", {
      exact: true,
    })
    .fill("Étude géotechnique, stabilité vérifiée.");
  await page
    .getByLabel("Justification des tassements différentiels et des rotations", {
      exact: true,
    })
    .fill("Étude géotechnique, déplacements vérifiés.");

  await calculate.click();
  await expect(page.getByText("As proposé").first()).toBeVisible();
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
  await expect(dialog.getByRole("checkbox")).toHaveCount(6);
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
  await expect(net).toHaveValue("800");
  await net.fill("50");
  await expect(page.getByText("As proposé")).toHaveCount(0);
  await calculate.click();
  await expect(page.getByText(/Portance insuffisante/)).toBeVisible();
});
test("Filante · changement d’unités et tassement Ménard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/footing");
  await createStudy(page);
  await page.getByLabel("Type de fondation", { exact: true }).click();
  await page.getByRole("option", { name: /Filante sous mur/ }).click();
  await expect(
    page.getByLabel("N ELU fondamental", { exact: true }),
  ).toHaveValue("0");
  await page
    .getByLabel("Tassement à l’ELS quasi-permanent", { exact: true })
    .click();
  await page.getByRole("option", { name: /Méthode pressiométrique/ }).click();
  for (const [label, value] of Object.entries({
    "Largeur B": 3,
    "N ELU fondamental": 140,
    "N ELS caractéristique": 100,
    "N ELS quasi-permanent": 87,
    "Résistance nette qnet": 640,
    "Longueur réelle": 15,
    "Contrainte effective avant travaux": 16,
    "Module Ec": 6,
    "Module Ed": 9,
    "Coefficient α": 0.5,
    "Tassement admissible": 10,
  })) {
    await page.getByLabel(label, { exact: true }).fill(String(value));
  }
  await page
    .getByLabel("Justification de la stabilité et des autres états limites", {
      exact: true,
    })
    .fill("Étude géotechnique, stabilité vérifiée.");
  await page
    .getByLabel("Justification des tassements différentiels et des rotations", {
      exact: true,
    })
    .fill("Étude géotechnique, déplacements vérifiés.");
  await page.getByRole("button", { name: "Calculer la semelle" }).click();
  await expect(page.getByText("Sens B · par mètre")).toBeVisible();
  await expect(page.getByText("Total / seuil")).toBeVisible();
  await expect(page.getByText("As proposé")).toHaveCount(1);
});
