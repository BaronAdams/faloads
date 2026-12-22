import { test, expect, type Page } from "@playwright/test";
import { createStudy, parameters } from "./helpers";
import { mkdirSync, readFileSync } from "node:fs";
async function noNestedScroll(page: Page) {
  const nested = await page.getByRole("dialog").evaluate((root) => {
    const elements = [root, ...root.querySelectorAll("*")].filter((e) => {
      const r = e.getBoundingClientRect(),
        s = getComputedStyle(e);
      return (
        r.width > 1 &&
        r.height > 1 &&
        /auto|scroll/.test(s.overflowY) &&
        e.scrollHeight > e.clientHeight + 3
      );
    });
    return elements
      .filter((e) =>
        elements.some((parent) => parent !== e && parent.contains(e)),
      )
      .map((e) => e.className || e.getAttribute("data-slot"));
  });
  expect(nested).toEqual([]);
}
async function start(page: Page, type = "column") {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto(`/#/new/${type}`);
  await createStudy(page, "Poteau — ergonomie");
}
async function capture(page: Page, name: string) {
  if (process.env.COLUMN_REVIEW_OUT) {
    mkdirSync(process.env.COLUMN_REVIEW_OUT, { recursive: true });
    await page.screenshot({
      path: `${process.env.COLUMN_REVIEW_OUT}/${test.info().project.name}-${name}.png`,
    });
  }
}
test("column dimensions, field tooltip and illustrated parameters stay usable", async ({
  page,
}) => {
  await start(page);
  await capture(page, "header");
  await parameters(page);
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("button", { name: "Note et plans", exact: true }),
  ).toHaveCount(0);
  const preset = dialog.getByRole("combobox", {
    name: "Appliquer une section",
    exact: true,
  });
  await preset.click();
  const options = page.getByRole("option");
  const name = await options.nth(1).innerText();
  await options.nth(1).click();
  await expect(preset).toContainText(name);
  const b = dialog.getByRole("textbox", { name: "Largeur b", exact: true }),
    height = dialog.getByRole("textbox", {
      name: "Hauteur libre l",
      exact: true,
    });
  const before = (await height.boundingBox())!.y - (await b.boundingBox())!.y;
  await b.fill("0");
  await expect(page.getByRole("tooltip")).toContainText("entre 10 et 300");
  expect(
    (await height.boundingBox())!.y - (await b.boundingBox())!.y,
  ).toBeCloseTo(before, 3);
  await expect
    .poll(async () => {
      const tip = (await page.getByRole("tooltip").boundingBox())!;
      const footer = (await dialog
        .getByRole("button", { name: "Annuler", exact: true })
        .boundingBox())!;
      return tip.y + tip.height <= footer.y - 4;
    })
    .toBe(true);
  expect(
    (await page.getByRole("tooltip").boundingBox())!.y,
  ).toBeGreaterThanOrEqual(
    (await b.boundingBox())!.y + (await b.boundingBox())!.height,
  );
  await capture(page, "error-tooltip");
  await b.fill("40");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await dialog.getByRole("combobox", { name: "Liaisons", exact: true }).click();
  await page
    .getByRole("option", { name: "Encastré – libre", exact: true })
    .click();
  await expect(
    dialog.getByRole("img", {
      name: "Schéma mécanique du poteau et définition des longueurs de flambement",
    }),
  ).toContainText("tête libre");
  await dialog.locator(".rc-length-sketch").scrollIntoViewIfNeeded();
  await capture(page, "geometry");
  if (process.env.COLUMN_REVIEW_OUT) {
    await dialog
      .locator(".rc-parameter-body")
      .evaluate((e) => (e.scrollTop = 0));
    await capture(page, "geometry-top");
  }
  await noNestedScroll(page);
  await dialog.getByRole("button", { name: "Matériaux", exact: true }).click();
  await expect(
    dialog.getByRole("combobox", { name: "Classe d’exposition", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("combobox", { name: "Classe structurale", exact: true }),
  ).toBeVisible();
  await capture(page, "materials");
  await noNestedScroll(page);
  await dialog.getByRole("button", { name: "Actions", exact: true }).click();
  await dialog
    .getByText(/Excentricités et charges locales/)
    .first()
    .click();
  await expect(
    dialog.getByRole("textbox", {
      name: "Excentricité y — action 1",
      exact: true,
    }),
  ).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: /Tête y/ })).toHaveCount(0);
  await capture(page, "actions");
  await noNestedScroll(page);
  await dialog.getByRole("button", { name: "Armatures", exact: true }).click();
  await expect(
    dialog.getByRole("checkbox", { name: "HA16", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("combobox", { name: "Diamètre des angles" }),
  ).toHaveCount(0);
  for (const phi of [12, 14, 20, 25, 32])
    await dialog
      .getByRole("checkbox", { name: `HA${phi}`, exact: true })
      .uncheck();
  await expect(
    dialog.getByRole("checkbox", { name: "HA16", exact: true }),
  ).toBeDisabled();
  await capture(page, "diameters");
  await noNestedScroll(page);
  await dialog
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
            .projects[0]?.data.geometry.static_scheme,
      ),
    )
    .toBe("console");
});
test("note and plan exports expose professional formats and editable title blocks", async ({
  page,
}) => {
  test.setTimeout(180000);
  await start(page);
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
  let d = page.getByRole("dialog");
  await expect(
    d.getByRole("button", { name: "Source Typst", exact: true }),
  ).toHaveCount(0);
  await d
    .getByText("Informations de la note et cartouche des plans", {
      exact: true,
    })
    .click();
  await expect(
    d.getByRole("textbox", { name: "Vérifié par", exact: true }),
  ).toBeVisible();
  await d
    .getByRole("textbox", { name: "Indice du plan", exact: true })
    .fill("C");
  await d
    .getByRole("textbox", { name: "Numéro · BA-P01", exact: true })
    .fill("PC-101");
  await capture(page, "report");
  await noNestedScroll(page);
  const downloaded = page.waitForEvent("download", { timeout: 150000 });
  await d.getByRole("button", { name: "Générer le PDF", exact: true }).click();
  const pdf = await downloaded;
  expect(
    readFileSync((await pdf.path())!)
      .subarray(0, 5)
      .toString(),
  ).toBe("%PDF-");
  if (process.env.COLUMN_REVIEW_OUT)
    await pdf.saveAs(
      `${process.env.COLUMN_REVIEW_OUT}/${test.info().project.name}-column-note.pdf`,
    );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("structcalc.workspace.v1")!)
            .projects[0]?.data.documentation?.titleBlock?.sheets?.["BA-P01"]
            ?.number,
      ),
    )
    .toBe("PC-101");
  await page
    .getByRole("button", {
      name: "Exporter le plan de ferraillage",
      exact: true,
    })
    .click();
  d = page.getByRole("dialog");
  await expect(d.getByRole("radio")).toHaveCount(2);
  await expect(
    d.getByRole("radio", { name: "Source LaTeX / TikZ", exact: true }),
  ).toHaveCount(0);
  await d.getByText("Modifier le cartouche", { exact: true }).click();
  await capture(page, "plan-export");
  await noNestedScroll(page);
});
for (const type of ["wall", "footing", "beam-size"])
  test(`${type} uses one scrolling parameter body`, async ({ page }) => {
    await start(page, type);
    await parameters(page);
    await noNestedScroll(page);
  });

test("native desktop ribbon labels and parameter body remain visible", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop");
  await page.addInitScript(() =>
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: {
        invoke: async (command: string, args: Record<string, unknown>) => {
          if (command === "read_workspace")
            return JSON.parse(
              localStorage.getItem("structcalc.workspace.v1") ?? "null",
            );
          if (command === "write_workspace")
            localStorage.setItem(
              "structcalc.workspace.v1",
              JSON.stringify(args.value),
            );
          return null;
        },
      },
    }),
  );
  await start(page);
  const group = page.locator(".rc-ribbon-geometry");
  for (const label of await group.locator("label").all()) {
    const b = await label.boundingBox(),
      g = await group.boundingBox();
    expect(b!.x).toBeGreaterThanOrEqual(g!.x);
    expect(b!.width).toBeGreaterThan(1);
  }
  await capture(page, "native-header");
  await parameters(page);
  await noNestedScroll(page);
  await capture(page, "native-geometry");
});

test("cartouche is editable before the first column calculation", async ({
  page,
}) => {
  await start(page);
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  const d = page.getByRole("dialog");
  await d
    .getByText("Informations de la note et cartouche des plans", {
      exact: true,
    })
    .click();
  await expect(
    d.getByRole("textbox", { name: "Numéro · BA-P01", exact: true }),
  ).toBeVisible();
  await noNestedScroll(page);
});
