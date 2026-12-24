import { test, expect } from "@playwright/test";
import { createStudy, parameters } from "./helpers";
import { mkdirSync } from "node:fs";
test("common G/Q eccentricities use fixed LaTeX references and located horizontal loads", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/column");
  await createStudy(page);
  await parameters(page);
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("combobox", { name: "Définition de l₀", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Poteau entre 2 planchers", exact: true })
    .click();
  await expect(dialog.locator(".rc-length-sketch")).toContainText(
    "Deux planchers",
  );
  if (process.env.COLUMN_REVIEW_OUT) {
    mkdirSync(process.env.COLUMN_REVIEW_OUT, { recursive: true });
    await dialog.locator(".rc-length-sketch").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${process.env.COLUMN_REVIEW_OUT}/${info.project.name}-floors.png`,
    });
  }
  await dialog.getByRole("button", { name: "Actions", exact: true }).click();
  const figure = dialog.getByTestId("column-load-reference");
  const before = await figure.innerHTML();
  await expect(figure.locator('[data-latex="P(e_z,e_y)"]')).toHaveCount(1);
  await dialog.getByLabel("Charge permanente G", { exact: true }).fill("1390");
  await dialog
    .getByLabel("Charge d’exploitation Q", { exact: true })
    .fill("1000");
  await dialog
    .getByLabel("Excentricité ez de G et Q", { exact: true })
    .fill("0.03");
  await dialog
    .getByLabel("Excentricité ey de G et Q", { exact: true })
    .fill("-0.02");
  expect(await figure.innerHTML()).toBe(before);
  const add = dialog.getByRole("button", {
    name: "Ajouter une force horizontale",
    exact: true,
  });
  await add.click();
  await dialog
    .getByLabel("Intensité horizontale 1", { exact: true })
    .fill("12");
  await dialog
    .getByLabel("Hauteur de la force 1 depuis le pied", { exact: true })
    .fill("1.6");
  await add.click();
  await dialog
    .getByRole("combobox", { name: "Type de force 2", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Répartie uniforme", exact: true })
    .click();
  await dialog
    .getByLabel("Intensité horizontale 2", { exact: true })
    .fill("-2");
  await dialog
    .getByLabel("Début de la charge répartie 2", { exact: true })
    .fill("0.4");
  await dialog
    .getByLabel("Fin de la charge répartie 2", { exact: true })
    .fill("2.3");
  await dialog
    .getByRole("combobox", {
      name: "Nature de la charge horizontale 2",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Permanente G", exact: true }).click();
  if (process.env.COLUMN_REVIEW_OUT) {
    mkdirSync(process.env.COLUMN_REVIEW_OUT, { recursive: true });
    await figure
      .locator(".rc-action-views > svg")
      .first()
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${process.env.COLUMN_REVIEW_OUT}/${info.project.name}-common-loads.png`,
    });
  }
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem("structcalc.workspace.v1")!,
          ).projects[0].data.loads.actions.find((a: any) => a.category === "G")
            .N_kN,
      ),
    )
    .toBe(1390);
  const actions = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("structcalc.workspace.v1")!).projects[0]
        .data.loads.actions,
  );
  const g = actions.find((a: any) => a.category === "G"),
    q = actions.find((a: any) => a.category === "Q");
  expect(g.N_kN).toBe(1390);
  expect(q.N_kN).toBe(1000);
  expect(g.eccentricity_m).toEqual({ z: 0.03, y: -0.02 });
  expect(q.eccentricity_m).toEqual(g.eccentricity_m);
  expect(g.transverse[0]).toMatchObject({
    q_kN_m: -2,
    z_start_m: 0.4,
    z_end_m: 2.3,
  });
  expect(q.transverse[0]).toMatchObject({ F_kN: 12, z_m: 1.6 });
});
