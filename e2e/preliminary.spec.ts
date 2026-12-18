import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createStudy } from "./helpers";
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
});
async function study(page: Page, type: string) {
  await page.goto(`/#/new/${type}`);
  await createStudy(page, `Prédimensionnement ${type}`);
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  return page.getByRole("dialog");
}
async function capture(page: Page, name: string, mode: string) {
  mkdirSync(".impeccable/review/preliminary", { recursive: true });
  await page.screenshot({
    path: `.impeccable/review/preliminary/${mode}-${name}.png`,
    animations: "disabled",
    fullPage: true,
  });
}
test("poteau : recalcul, lecture seule, mode manuel, annulation et persistance", async ({
  page,
}, info) => {
  const d = await study(page, "column"),
    auto = d.getByRole("checkbox", { name: "Prédimensionner automatiquement" }),
    b = d.getByLabel("Largeur b", { exact: true });
  await auto.check();
  await expect(b).not.toBeEditable();
  const initial = await b.inputValue();
  await d.getByLabel("Hauteur libre l", { exact: true }).fill("6");
  await expect(b).not.toHaveValue(initial);
  const proposed = await b.inputValue();
  await capture(page, "column-auto", info.project.name);
  await auto.uncheck();
  await expect(b).toBeEditable();
  await expect(b).toHaveValue(proposed);
  await b.fill("74");
  await d
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await expect(b).toHaveValue("74");
  await auto.check();
  await d.getByRole("button", { name: "Annuler", exact: true }).click();
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await expect(auto).not.toBeChecked();
  await expect(b).toHaveValue("74");
  await auto.check();
  await d
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () => localStorage.getItem("structcalc.workspace.v1") ?? "",
      ),
    )
    .toContain('"enabled":true');
  await page.reload();
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await expect(auto).toBeChecked();
  await expect(b).not.toBeEditable();
});
test("poutre : règle de portée et largeur d’appui réactives", async ({
  page,
}, info) => {
  const d = await study(page, "beam-size");
  await d
    .getByRole("checkbox", { name: "Prédimensionner automatiquement" })
    .check();
  const h = d.getByLabel("Hauteur totale h", { exact: true });
  await expect(h).not.toBeEditable();
  await d.getByLabel("Portée nue L1", { exact: true }).fill("8");
  await expect(h).toHaveValue("60");
  await capture(page, "beam-auto", info.project.name);
});
test("voile : épaisseur réactive aux données de géométrie et charges", async ({
  page,
}, info) => {
  const d = await study(page, "wall"),
    t = d.getByLabel("Épaisseur t", { exact: true });
  await d
    .getByRole("checkbox", { name: "Prédimensionner automatiquement" })
    .check();
  await expect(t).not.toBeEditable();
  const first = await t.inputValue();
  await d.getByLabel("Hauteur libre H", { exact: true }).fill("6");
  await expect(t).not.toHaveValue(first);
  await capture(page, "wall-auto", info.project.name);
  const before = await t.inputValue();
  await d.getByRole("button", { name: "Actions", exact: true }).click();
  await d
    .getByLabel("Effort normal NEd · compression +", { exact: true })
    .fill("5000");
  await d.getByRole("button", { name: "Géométrie", exact: true }).click();
  await expect(t).not.toHaveValue(before);
});
test("semelle : terrain manquant puis portance actualisée, sans confirmation externe périmée", async ({
  page,
}, info) => {
  const d = await study(page, "footing"),
    B = d.getByLabel("Largeur B", { exact: true });
  await d
    .getByRole("checkbox", { name: "Prédimensionner automatiquement" })
    .check();
  await expect(d.getByRole("alert")).toContainText("résistance du terrain");
  await capture(page, "footing-error", info.project.name);
  await d.getByRole("button", { name: "Terrain", exact: true }).click();
  await d.getByLabel("Résistance nette qnet", { exact: true }).fill("900");
  await d.getByRole("button", { name: "Géométrie", exact: true }).click();
  await expect(d.getByRole("alert")).toHaveCount(0);
  await expect(B).not.toBeEditable();
  const before = await B.inputValue();
  await d.getByRole("button", { name: "Actions", exact: true }).click();
  await d.getByLabel("Charge permanente G", { exact: true }).fill("3000");
  await d.getByRole("button", { name: "Géométrie", exact: true }).click();
  await expect(B).not.toHaveValue(before);
  await capture(page, "footing-auto", info.project.name);
});
test("soutènement : proportions du T, hauteur totale et sortie du domaine explicite", async ({
  page,
}, info) => {
  const d = await study(page, "retaining"),
    stem = d.getByLabel("Épaisseur du voile en pied", { exact: true });
  await d
    .getByRole("checkbox", { name: "Prédimensionner automatiquement" })
    .check();
  await expect(stem).not.toBeEditable();
  await d
    .getByLabel("Hauteur retenue H · au-dessus de la semelle", { exact: true })
    .fill("5");
  await expect(stem).toHaveValue("0,5");
  await capture(page, "retaining-auto", info.project.name);
  await d.getByRole("radio", { name: "Mur en L", exact: true }).click();
  await expect(d.getByRole("alert")).toContainText("mur en T");
  await d
    .getByRole("checkbox", { name: "Prédimensionner automatiquement" })
    .uncheck();
  await expect(stem).toBeEditable();
});
for (const type of ["slab", "stairs"])
  test(`${type} : épaisseur automatique et reprise manuelle`, async ({
    page,
  }, info) => {
    await page.goto(`/#/new/${type}`);
    await createStudy(page, `Prédimensionnement ${type}`);
    const auto = page.getByRole("checkbox", {
      name: "Prédimensionner automatiquement",
    });
    await auto.check();
    const e = page.getByLabel(
      type === "slab" ? "Épaisseur de dalle" : "Épaisseur de paillasse",
      { exact: true },
    );
    await expect(e).not.toBeEditable();
    if (type === "slab") {
      await page.getByLabel("Portée L", { exact: true }).fill("6");
      await expect(e).toHaveValue("25");
      await page.getByLabel("Sens porteurs", { exact: true }).click();
      await page
        .getByRole("option", { name: "Deux directions", exact: true })
        .click();
      await expect(e).toHaveValue("21");
    } else {
      const before = await e.inputValue();
      await page
        .getByLabel("Exploitation par surface horizontale", { exact: true })
        .fill("40");
      await expect(e).not.toHaveValue(before);
    }
    await capture(page, `${type}-auto`, info.project.name);
    await auto.uncheck();
    await expect(e).toBeEditable();
    await e.fill("27");
    await expect(e).toHaveValue("27");
  });
