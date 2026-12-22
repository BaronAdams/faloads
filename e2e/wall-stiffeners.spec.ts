import { test, expect } from "@playwright/test";
import { createStudy } from "./helpers";
import { mkdirSync } from "node:fs";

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
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/wall");
  await createStudy(page, "Voile avec raidisseurs");
});

for (const count of [1, 3])
  test(`${count} raidisseur(s) : saisie, calcul, persistance et péremption`, async ({
    page,
  }, info) => {
    test.setTimeout(180000);
    const editor = page.getByRole("dialog", { name: "Paramètres · voile BA" });
    const open = async () => {
      await page
        .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
        .click();
      return editor;
    };
    await open();
    await editor
      .getByRole("radio", { name: "Un raidisseur", exact: true })
      .click();
    if (count === 3) {
      await editor
        .getByRole("radio", { name: "Un raidisseur", exact: true })
        .press("ArrowRight");
      await editor
        .getByRole("button", { name: "Ajouter un raidisseur", exact: true })
        .click();
    }
    await expect(
      editor.getByRole("button", { name: /Supprimer R/ }),
    ).toHaveCount(count);
    for (let i = 1; i <= count; i++) {
      await editor
        .getByLabel(`R${i} · Longueur participante perpendiculaire`, {
          exact: true,
        })
        .fill(i === 3 ? "0.9" : "0.8");
      await editor
        .getByLabel(`Longueur participante et solidarité de R${i} justifiées`, {
          exact: true,
        })
        .check();
      await editor
        .getByLabel(`Capacité de maintien latéral de R${i} justifiée`, {
          exact: true,
        })
        .check();
    }
    await editor.getByRole("button", { name: "Actions", exact: true }).click();
    await editor
      .getByLabel("Moment dans le plan M∥", { exact: true })
      .fill("-120");
    await editor
      .getByLabel(
        "Efforts et poids propres confirmés pour le voile et ses raidisseurs",
        { exact: true },
      )
      .check();
    await editor
      .getByRole("button", { name: "Appliquer les paramètres", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Lancer le calcul", exact: true })
      .click();
    await expect(page.locator(".wall-study-status")).toContainText(
      "Calcul actualisé",
      { timeout: 120000 },
    );
    const results = page.getByRole("dialog", { name: "Résultats · voile BA" });
    await results
      .getByRole("button", { name: "Stabilité", exact: true })
      .click();
    await results
      .getByRole("button", {
        name: "Section composée et raidisseurs",
        exact: true,
      })
      .click();
    await expect(results).toContainText("R1");
    if (count === 3) await expect(results).toContainText("R3");
    await results
      .getByRole("button", { name: "Fermer les résultats", exact: true })
      .click();
    await expect(
      page.locator(`svg[aria-label="Voile avec ${count} raidisseurs"]`),
    ).toBeVisible();
    mkdirSync(".impeccable/review/stiffeners", { recursive: true });
    await page.screenshot({
      path: `.impeccable/review/stiffeners/${info.project.name}-${count}.png`,
      animations: "disabled",
    });
    await page
      .getByRole("button", { name: "Plan de ferraillage", exact: true })
      .click();
    await expect(
      page.getByRole("img", {
        name: "Plan de ferraillage BA-VE",
        exact: true,
      }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("img", { name: "Plan de ferraillage BA-VE", exact: true })
          .locator("text")
          .filter({ hasText: "RÉPARTITION DES ARMATURES ET REPÉRAGE" })
          .evaluate((el) => getComputedStyle(el).fontSize),
      )
      .toBe("3.4px");
    const sheets = page.getByRole("combobox", {
      name: "Planche de ferraillage",
      exact: true,
    });
    await expect(sheets.locator("option")).toHaveCount(count === 3 ? 4 : 2);
    await sheets.selectOption("0");
    await expect(
      page.getByRole("img", {
        name: "Plan de ferraillage BA-VE",
        exact: true,
      }),
    ).toBeVisible();
    if (count === 3) {
      await sheets.selectOption("2");
      await expect(
        page.getByRole("img", {
          name: "Plan de ferraillage BA-VR02",
          exact: true,
        }),
      ).toBeVisible();
      await sheets.selectOption("0");
    }
    await page.screenshot({
      path: `.impeccable/review/stiffeners/${info.project.name}-${count}-plan.png`,
      animations: "disabled",
    });
    await page.reload();
    await open();
    await expect(
      editor.getByRole("button", { name: /Supprimer R/ }),
    ).toHaveCount(count);
    await editor
      .getByLabel("R1 · Longueur participante perpendiculaire", { exact: true })
      .fill("1");
    await expect(
      editor.getByLabel(
        "Longueur participante et solidarité de R1 justifiées",
        { exact: true },
      ),
    ).not.toBeChecked();
    await editor.getByRole("button", { name: "Actions", exact: true }).click();
    await expect(
      editor.getByLabel(
        "Efforts et poids propres confirmés pour le voile et ses raidisseurs",
        { exact: true },
      ),
    ).not.toBeChecked();
    await editor
      .getByRole("button", { name: "Appliquer les paramètres", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Plan de ferraillage", exact: true }),
    ).toBeDisabled();
    await expect(
      page.locator('svg[aria-label^="Plan de ferraillage BA-V"]'),
    ).toHaveCount(0);
  });
