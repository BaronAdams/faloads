import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createStudy, parameters } from "./helpers";

test.beforeEach(async ({ page }, info) => {
  await page.addInitScript((phone) => {
    Object.assign(window, {
      isTauri: true,
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => {} },
      __TAURI_INTERNALS__: {
        transformCallback: () => 1,
        unregisterCallback: () => {},
        invoke: async (cmd: string, args: any) => {
          if (cmd === "desktop_menu_ready") return false;
          if (cmd === "plugin:event|listen") return 1;
          if (cmd === "read_workspace")
            return JSON.parse(
              localStorage.getItem("structcalc.workspace.v1") ?? "null",
            );
          if (cmd === "write_workspace")
            localStorage.setItem(
              "structcalc.workspace.v1",
              JSON.stringify(args.value),
            );
          return null;
        },
      },
    });
    if (phone)
      Object.defineProperty(navigator, "userAgent", {
        value: "Mozilla/5.0 (Linux; Android 15) Mobile",
      });
  }, info.project.name === "mobile");
  page.on("pageerror", (e) => {
    throw e;
  });
});

async function study(page: Page, type: "beam-size" | "column") {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto(`/#/new/${type}`);
  await createStudy(
    page,
    type === "column"
      ? "Poteau · action horizontale"
      : "Poutre · torsion générique",
  );
}
async function run(page: Page) {
  await page
    .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul actualisé",
    { timeout: 120000 },
  );
  await expect(page.locator(".calculation-veil")).toHaveCount(0);
}
async function capture(page: Page, name: string) {
  mkdirSync(".impeccable/review/torsion-horizontal", { recursive: true });
  await page.screenshot({
    path: `.impeccable/review/torsion-horizontal/${name}.png`,
    animations: "disabled",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
test("generic torsion confirms, calculates offline, reads T and persists stale changes", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await study(page, "beam-size");
  await parameters(page);
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Torsion", exact: true }).click();
  await dialog
    .getByRole("checkbox", { name: "Prendre en compte la torsion" })
    .check();
  await dialog
    .getByRole("checkbox", { name: "Appui 1 bloqué en torsion", exact: true })
    .check();
  await dialog
    .getByLabel("Excentricité G/Q — Travée 1", { exact: true })
    .fill("0,15");
  await dialog
    .getByRole("button", { name: "Couple ponctuel", exact: true })
    .click();
  await dialog.getByLabel("Couple G — torsion 1", { exact: true }).fill("8");
  await dialog.getByLabel("Couple Q — torsion 1", { exact: true }).fill("2");
  await page.locator(".rc-parameter-body").evaluate((e) => {
    e.scrollTop = 0;
  });
  await capture(page, `beam-parameters-${info.project.name}`);
  await dialog.getByRole("button", { name: "Méthode", exact: true }).click();
  await dialog
    .getByRole("combobox", {
      name: "Liaison de la poutre aux appuis",
      exact: true,
    })
    .click();
  await page.getByRole("option", { name: "Poutre posée", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect(page.getByTestId("rc-applied-torque")).toHaveCount(1);
  await run(page);
  await page.getByRole("button", { name: "T", exact: true }).click();
  await expect(page.getByTestId("playground").locator("polyline")).toHaveCount(
    2,
  );
  await capture(page, `beam-diagram-${info.project.name}`);
  await page
    .getByRole("button", { name: "Ouvrir les résultats", exact: true })
    .click();
  await page
    .getByTestId("rc-results")
    .getByRole("button", { name: "Torsion", exact: true })
    .click();
  await expect(page.getByTestId("rc-results")).toContainText(
    "Compléments à détailler avant exécution",
  );
  await capture(page, `beam-results-${info.project.name}`);
  await page
    .getByRole("button", { name: "Revenir au schéma", exact: true })
    .click();
  await parameters(page);
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Torsion", exact: true }).click();
  await dialog
    .getByLabel("Excentricité G/Q — Travée 1", { exact: true })
    .fill("0,2");
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect(page.locator(".rc-workspace-status")).toContainText(
    "Calcul non actualisé",
  );
  await expect(page.getByTestId("rc-diagram-axes")).toHaveCount(0);
  await page.reload();
  await parameters(page);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Torsion", exact: true })
    .click();
  await expect(
    page.getByLabel("Excentricité G/Q — Travée 1", { exact: true }),
  ).toHaveValue("0,2");
});
test("horizontal forces are directly discoverable, drawn in the chosen plane and included in My", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await study(page, "column");
  await parameters(page);
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Liaisons", exact: true }).click();
  await page
    .getByRole("option", { name: "Encastré – libre", exact: true })
    .click();
  await dialog
    .getByRole("combobox", { name: "Schéma transversal", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Console encastrée en pied", exact: true })
    .click();
  await dialog
    .getByRole("checkbox", { name: "Structure contreventée", exact: true })
    .uncheck();
  await dialog.getByRole("button", { name: "Actions", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Ajouter une force horizontale", exact: true })
    .first()
    .click();
  await dialog
    .getByLabel("Intensité horizontale 1 — action 1", { exact: true })
    .fill("20");
  await capture(page, `column-parameters-${info.project.name}`);
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect(page.getByTestId("rc-horizontal-force")).toHaveCount(1);
  await capture(page, `column-structure-${info.project.name}`);
  await page
    .getByLabel("Plan des forces horizontales", { exact: true })
    .selectOption("z");
  await expect(page.getByTestId("rc-horizontal-force")).toHaveCount(0);
  await page
    .getByLabel("Plan des forces horizontales", { exact: true })
    .selectOption("y");
  await run(page);
  await page.getByRole("button", { name: "My", exact: true }).click();
  await expect(page.getByTestId("rc-diagram-axes")).toHaveCount(1);
  await expect(
    page.getByTestId("playground").locator("polyline").first(),
  ).toBeVisible();
  await capture(page, `column-diagram-${info.project.name}`);
});
