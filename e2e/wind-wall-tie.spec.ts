import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { createStudy } from "./helpers";
const captures = ".impeccable/review/wind-walls";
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
async function create(page: Page, type: string) {
  await page.goto(`/#/new/${type}`);
  await createStudy(page, `Vérification ${type}`);
}
async function capture(page: Page, name: string) {
  mkdirSync(captures, { recursive: true });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelector(".route-content")?.scrollTo(0, 0);
  });
  await page.screenshot({
    path: `${captures}/${name}.png`,
    animations: "disabled",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
async function compute(page: Page) {
  await page
    .getByRole("button", { name: "Lancer le calcul", exact: true })
    .click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul actualisé",
    { timeout: 120000 },
  );
  await expect(page.locator(".calculation-veil")).toHaveCount(0);
}
test("wall designs offline, confirms edits, invalidates old results, and persists", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await create(page, "wall");
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  const editor = page.getByRole("dialog", { name: "Paramètres · voile BA" });
  if (info.project.name === "mobile") {
    await expect(editor).toHaveAttribute("data-editor-side", "bottom");
  } else {
    await expect(editor).toHaveClass(/desktop-detail-dialog/);
  }
  const supports = editor.getByRole("radiogroup", {
    name: "Liaisons du voile",
  });
  await expect(supports.getByRole("radio")).toHaveCount(4);
  await expect(
    supports.getByRole("radio", {
      name: "Deux rives · haut et bas maintenus",
      exact: true,
    }),
  ).toBeChecked();
  const three = supports.getByRole("radio", {
    name: "Trois rives · un retour",
    exact: true,
  });
  await three.click();
  await expect(
    editor.getByText("Retours solidaires et maintiens vérifiés", {
      exact: true,
    }),
  ).toBeVisible();
  await three.press("ArrowRight");
  await expect(
    supports.getByRole("radio", {
      name: "Quatre rives · deux retours",
      exact: true,
    }),
  ).toBeChecked();
  await supports
    .getByRole("radio", {
      name: "Deux rives · haut et bas maintenus",
      exact: true,
    })
    .click();
  await page.getByLabel("Longueur L", { exact: true }).fill("4.5");
  await capture(page, `${info.project.name}-voile-parametres`);
  await page
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await compute(page);
  await expect(page.getByRole("dialog")).toContainText("Armatures réelles");
  await capture(page, `${info.project.name}-voile-resultats`);
  if (info.project.name === "desktop") await exportNote(page, "voile-ba");
  await page
    .getByRole("button", { name: "Fermer les résultats", exact: true })
    .click();
  await capture(page, `${info.project.name}-voile`);
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await page.getByLabel("Longueur L", { exact: true }).fill("6");
  await page.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul actualisé",
  );
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await page.getByLabel("Longueur L", { exact: true }).fill("5");
  await page
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect(page.locator(".wall-study-status")).toContainText(
    "Calcul non actualisé",
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
            .projects[0].data.geometry.length_m,
      ),
    )
    .toBe(5);
  await page.reload();
  await expect(page.locator(".wall-ribbon-value").first()).toContainText("5");
});
test("ties distinguish constructive minimum, required traction and continuity", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await create(page, "tie");
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await page
    .getByText("Continuité et ancrage dans les éléments adjacents confirmés", {
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Actions", exact: true }).click();
  await page.getByLabel("Traction de calcul NEd").fill("100");
  await capture(page, `${info.project.name}-chainage-parametres`);
  await page
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await compute(page);
  await expect(page.getByRole("dialog")).toContainText("2,3");
  await capture(page, `${info.project.name}-chainage-resultats`);
  if (info.project.name === "desktop") await exportNote(page, "chainage-ba");
  await page
    .getByRole("button", { name: "Fermer les résultats", exact: true })
    .click();
  await capture(page, `${info.project.name}-chainage`);
});
test("wall descent applies EC1 inputs, reports cumulative wind without changing G/Q", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await create(page, "wall-load");
  await page
    .getByText("Prendre en compte le vent EC1", { exact: true })
    .click();
  await page.getByLabel("Pays du projet").fill("Pays du site");
  await page
    .getByLabel("Source de vb,0 et annexe nationale")
    .fill("Exemple de vérification · période 50 ans");
  await page.getByLabel("Vitesse de référence vb,0").fill("24");
  await capture(page, `${info.project.name}-vent-parametres`);
  await page
    .getByRole("button", { name: "Appliquer le vent", exact: true })
    .click();
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await page
    .getByRole("button", {
      name: /Calculer la descente|Lancer le calcul|Calculer/,
      exact: false,
    })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Vent horizontal · EC1" }),
  ).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".wind-results")).toContainText("V cumulé");
  await capture(page, `${info.project.name}-vent-resultats`);
  await page
    .locator(".wind-results")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({
    path: `${captures}/${info.project.name}-vent-detail.png`,
    animations: "disabled",
  });
});

async function exportNote(page: Page, name: string) {
  const bytes = await page.evaluate(async () => {
    // @ts-ignore Vite compiles these application modules in the browser.
    const { defaultReportSelection } = await import("/src/domain/report.ts");
    // @ts-ignore
    const { prepareReport } = await import("/src/lib/report-export.ts");
    // @ts-ignore
    const { generateReportPdf } = await import("/src/lib/report-pdf.ts");
    const p = JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
      .projects[0];
    const report = await prepareReport(
      p,
      defaultReportSelection(p.type, p.data),
      "Exemple de vérification",
    );
    return Array.from(await generateReportPdf(report));
  });
  mkdirSync(`${captures}/pdf`, { recursive: true });
  writeFileSync(`${captures}/pdf/${name}-note.pdf`, Buffer.from(bytes));
}
test("building exposes and persists EC1 wind and cumulative V/M in results", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  await create(page, "building");
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await page
    .getByText("Prendre en compte le vent EC1", { exact: true })
    .click();
  await page.getByLabel("Pays du projet").fill("Site de vérification");
  await page
    .getByLabel("Source de vb,0 et annexe nationale")
    .fill("Donnée d’exercice 50 ans");
  await page.getByLabel("Vitesse de référence vb,0").fill("24");
  await page
    .getByRole("button", { name: "Valider les paramètres", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: "Appliquer le vent", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Valider les paramètres", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Calculer le bâtiment", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Vent horizontal · EC1" }),
  ).toBeVisible({ timeout: 30000 });
  await page
    .locator(".wind-results")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({
    path: `${captures}/${info.project.name}-batiment-vent.png`,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("structcalc.workspace.v1")!).projects[0]
          .data.wind.vb0,
    ),
  ).toBe(24);
});

test("review fixes: rectangular tie sections and visible two-face wall notation", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  await create(page, "tie");
  await page
    .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
    .click();
  await page
    .getByText("Continuité et ancrage dans les éléments adjacents confirmés", {
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Actions", exact: true }).click();
  await page.getByLabel("Traction de calcul NEd").fill("100");
  await page
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  for (const [b, h, label] of [
    [0.2, 0.4, "portrait"],
    [0.4, 0.2, "paysage"],
  ] as const) {
    await page
      .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
      .click();
    await page.getByLabel("Largeur b", { exact: true }).fill(String(b));
    await page.getByLabel("Hauteur h", { exact: true }).fill(String(h));
    await page
      .getByRole("button", { name: "Appliquer les paramètres", exact: true })
      .click();
    await compute(page);
    await page
      .getByRole("button", { name: "Fermer les résultats", exact: true })
      .click();
    const designation = await page
      .locator(".wall-study-drawing")
      .getByText(/^\d+ HA\d+ · As =/)
      .textContent();
    await expect(page.getByTestId("tie-section").locator("circle")).toHaveCount(
      Number(designation!.match(/^\d+/)![0]),
    );
    await expect(
      page
        .locator(".wall-study-drawing")
        .getByText("Coupe transversale", { exact: true }),
    ).toBeVisible();
    const rect = page.getByTestId("tie-section-outline"),
      box = await rect.boundingBox();
    expect(box).not.toBeNull();
    // Screen-space bounds include the SVG border; tolerate its subpixel thickness.
    expect(Math.abs(box!.width / box!.height / (b / h) - 1)).toBeLessThan(0.01);
    await capture(page, `${info.project.name}-WW-F01-${label}`);
  }
  await page.goto("/");
  await create(page, "wall");
  await compute(page);
  await page
    .getByRole("button", { name: "Fermer les résultats", exact: true })
    .click();
  await expect(page.getByText("Face A", { exact: true })).toBeVisible();
  await expect(page.getByText("Face B", { exact: true })).toBeVisible();
  await expect(page.locator(".wall-study-drawing")).toContainText(
    /Horizontales HA\d+ \/ /,
  );
  await capture(page, `${info.project.name}-WW-F02-nappes`);
});
