import { test, expect } from "@playwright/test";
import { createStudy, parameters } from "./helpers";
import { readFileSync } from "node:fs";

test("beam preview shows physical columns and inward 135 hooks, then retains 90 and straight choices", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await page.addInitScript(() => {
    const Original = window.Worker;
    window.Worker = class extends Original {
      constructor(url, options) {
        super(url, options);
        this.addEventListener("message", (e) => {
          if (e.data?.result?.kind === "rc-beam")
            (window as any).__hooksResult = e.data.result;
        });
      }
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/beam-size");
  await createStudy(page, "Poutre — poteaux et crochets intérieurs");
  await parameters(page);
  let form = page.getByRole("dialog");
  await form.getByLabel("Largeur appui 1", { exact: true }).fill("0,3");
  await form
    .getByLabel("Largeur du dernier appui", { exact: true })
    .fill("0,6");
  await form.getByRole("button", { name: "Armatures", exact: true }).click();
  for (const side of ["gauche", "droit"])
    await expect(
      form.getByRole("combobox", { name: `Ancrage ${side}`, exact: true }),
    ).toContainText("135°");
  await form.getByRole("button", { name: "Méthode", exact: true }).click();
  await form
    .getByRole("combobox", {
      name: "Liaison de la poutre aux appuis",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Poutre posée", exact: true }).click();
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
  const left = page.getByTestId("rc-physical-support-0").locator("rect"),
    right = page.getByTestId("rc-physical-support-1").locator("rect");
  await expect(left).toBeVisible();
  expect(
    await right.evaluate((e) => (e as SVGGraphicsElement).getBBox().width),
  ).toBeCloseTo(
    2 * (await left.evaluate((e) => (e as SVGGraphicsElement).getBBox().width)),
    2,
  );
  await expect(page.getByTestId("rc-rdm-support")).toHaveCount(0);
  await expect(page.getByTestId("rc-physical-support-1")).toContainText(
    /60(?:,0)? cm/,
  );
  expect(
    await page.evaluate(
      () =>
        (window as any).__hooksResult.bars[0].bottom.groups[0].end_details.left
          .shape,
    ),
  ).toBe("hook135");
  if (process.env.BEAM_HOOKS_OUT)
    await page.screenshot({
      path: `${process.env.BEAM_HOOKS_OUT}/${info.project.name}-135.png`,
      animations: "disabled",
    });
  const views = page.getByRole("group", { name: "Affichage du modèle" });
  await views.getByRole("button", { name: "Structure", exact: true }).click();
  await expect(page.getByTestId("rc-rdm-support")).toHaveCount(2);
  await views.getByRole("button", { name: "Armatures", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Exporter le plan de ferraillage",
      exact: true,
    })
    .click();
  let dialog = page.getByRole("dialog");
  const pdfEvent = page.waitForEvent("download", { timeout: 90000 });
  await dialog
    .getByRole("button", { name: "Exporter PDF", exact: true })
    .click();
  const pdf = await pdfEvent;
  expect(await pdf.failure()).toBeNull();
  if (process.env.BEAM_HOOKS_OUT)
    await pdf.saveAs(
      `${process.env.BEAM_HOOKS_OUT}/${info.project.name}-plan.pdf`,
    );
  await page
    .getByRole("button", {
      name: "Exporter le plan de ferraillage",
      exact: true,
    })
    .click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByRole("radio", { name: "DXF · dessin modifiable", exact: true })
    .check();
  const dxfEvent = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Exporter DXF", exact: true })
    .click();
  const dxf = await dxfEvent;
  expect(readFileSync((await dxf.path())!, "utf8")).toContain("Crochet 135");
  await parameters(page);
  form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Armatures", exact: true }).click();
  for (const [side, shape] of [
    ["gauche", "Coude à 90°"],
    ["droit", "Droit"],
  ]) {
    await form
      .getByRole("combobox", { name: `Ancrage ${side}`, exact: true })
      .click();
    await page.getByRole("option", { name: shape, exact: true }).click();
  }
  await form
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul non actualisé",
  );
  await page
    .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul actualisé",
    { timeout: 90000 },
  );
  expect(
    await page.evaluate(
      () =>
        (window as any).__hooksResult.bars[0].bottom.groups[0].end_details.left
          .shape,
    ),
  ).toBe("bend90");
  expect(
    await page.evaluate(
      () =>
        (window as any).__hooksResult.bars[0].bottom.groups[0].end_details.right
          .shape,
    ),
  ).toBe("straight");
  await page.reload();
  await parameters(page);
  form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    form.getByRole("combobox", { name: "Ancrage gauche", exact: true }),
  ).toContainText("90°");
  await expect(
    form.getByRole("combobox", { name: "Ancrage droit", exact: true }),
  ).toContainText("Droit");
});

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
