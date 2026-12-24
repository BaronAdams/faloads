import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createStudy, parameters } from "./helpers";

test("BA document identity and title blocks persist in the project without invalidating a fresh calculation", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/beam-size");
  await createStudy(page, "B1 — note professionnelle");
  await parameters(page);
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Méthode", exact: true }).click();
  await dialog
    .getByRole("combobox", {
      name: "Liaison de la poutre aux appuis",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Poutre posée", exact: true }).click();
  await dialog.getByRole("button", { name: "Matériaux", exact: true }).click();
  await expect(
    dialog.getByRole("combobox", { name: "Classe structurale", exact: true }),
  ).toContainText("S4");
  await expect(
    dialog.getByRole("combobox", {
      name: "Résistance au feu exigée",
      exact: true,
    }),
  ).toContainText("Non exigée");
  await dialog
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
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByText("Informations de la note et cartouche des plans", {
      exact: true,
    })
    .click();
  await dialog.getByLabel("Repère de l’élément", { exact: true }).fill("B1");
  await dialog.getByLabel("Niveau de l’élément", { exact: true }).fill("R+2");
  await dialog
    .getByLabel("Bureau d’études / organisme", { exact: true })
    .fill("BET Sigma");
  await dialog.getByLabel("Indice du plan", { exact: true }).fill("B");
  await expect(
    dialog.getByRole("button", { name: /Source Typst/i }),
  ).toHaveCount(0);
  const pdfEvent = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Générer le PDF", exact: true })
    .click();
  expect(await (await pdfEvent).failure()).toBeNull();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul actualisé",
  );
  await page
    .getByRole("button", {
      name: "Exporter le plan de ferraillage",
      exact: true,
    })
    .click();
  dialog = page.getByRole("dialog");
  await dialog.getByText("Modifier le cartouche", { exact: true }).click();
  await dialog.getByLabel("Vérifié par", { exact: true }).fill("AB");
  await dialog
    .getByLabel("Numéro de la planche", { exact: true })
    .fill("PLAN-007");
  await dialog
    .getByLabel("Intitulé de la planche", { exact: true })
    .fill("Plan B1 pour revue");
  await expect(dialog.getByRole("radio", { name: /LaTeX|TikZ/i })).toHaveCount(
    0,
  );
  await dialog.getByLabel("DXF · dessin modifiable", { exact: true }).check();
  const downloadEvent = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Exporter DXF", exact: true })
    .click();
  const download = await downloadEvent;
  expect(await download.failure()).toBeNull();
  const source = readFileSync((await download.path())!, "utf8");
  expect(source).toContain("BET Sigma");
  expect(source).toContain("Plan PLAN-007");
  expect(source).toContain("Indice : B");
  expect(source).toContain("Plan B1 pour revue");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
            .projects[0].data.documentation?.titleBlock?.checkedBy,
      ),
    )
    .toBe("AB");
  await page.reload();
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByText("Informations de la note et cartouche des plans", {
      exact: true,
    })
    .click();
  await expect(
    dialog.getByLabel("Niveau de l’élément", { exact: true }),
  ).toHaveValue("R+2");
  await expect(
    dialog.getByLabel("Indice du plan", { exact: true }),
  ).toHaveValue("B");
  await expect(dialog.getByLabel("Vérifié par", { exact: true })).toHaveValue(
    "AB",
  );
});
