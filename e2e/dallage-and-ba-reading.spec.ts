import { test, expect } from "@playwright/test";
import { createStudy, parameters } from "./helpers";
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
});
test("Dallage replaces the balcony card and exports its own current note", async ({
  page,
}) => {
  await expect(page.locator('a[href="#/new/ground-slab"]')).toHaveCount(1);
  await expect(page.locator('a[href="#/new/balcony"]')).toHaveCount(0);
  await page.locator('a[href="#/new/ground-slab"]').click();
  await createStudy(page, "Dallage du hall");
  await expect(page.getByTestId("ground-slab-sketch")).toBeVisible();
  await expect(page.getByTestId("predim-result")).toContainText("3,60");
  await page.getByLabel("Longueur du dallage", { exact: true }).fill("8");
  await page
    .getByRole("button", { name: "Valider les données", exact: true })
    .click();
  await expect(page.getByTestId("predim-result")).toContainText("4,80");
  await page.reload();
  await expect(
    page.getByLabel("Longueur du dallage", { exact: true }),
  ).toHaveValue("8");
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("checkbox")).toHaveCount(4);
  const event = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Générer le PDF", exact: true })
    .click();
  expect(await (await event).failure()).toBeNull();
});
for (const type of ["column", "beam-size"])
  test(`${type}: white force probe reads positions, accepts input and hides stale values`, async ({
    page,
  }, info) => {
    test.setTimeout(120000);
    await page.goto(`/#/new/${type}`);
    await createStudy(page, "Lecture BA");
    if (type === "beam-size") {
      await parameters(page);
      const d = page.getByRole("dialog");
      await d.getByRole("button", { name: "Méthode", exact: true }).click();
      await d
        .getByRole("combobox", {
          name: "Liaison de la poutre aux appuis",
          exact: true,
        })
        .click();
      await page
        .getByRole("option", { name: "Poutre posée", exact: true })
        .click();
      await d
        .getByRole("button", { name: "Appliquer les paramètres", exact: true })
        .click();
    }
    await page
      .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
      .click();
    await expect(page.locator(".rc-workspace-status")).toContainText(
      "Calcul actualisé",
      { timeout: 90000 },
    );
    await page
      .getByRole("button", { name: type === "column" ? "N" : "M", exact: true })
      .click();
    const axes = page.getByTestId("rc-diagram-axes");
    // A horizontal/vertical SVG axis has a zero-height/width bounding box.
    await expect(axes.locator("line").first()).toBeAttached();
    if (info.project.name === "mobile")
      await page
        .getByRole("button", { name: "Lire une position", exact: true })
        .click();
    else {
      const p = await axes
        .locator("line")
        .first()
        .evaluate((el) => {
          const n = el as SVGLineElement,
            x = n.x1.baseVal.value * 0.6 + n.x2.baseVal.value * 0.4,
            y = n.y1.baseVal.value * 0.6 + n.y2.baseVal.value * 0.4;
          const point = new DOMPoint(x, y).matrixTransform(n.getScreenCTM()!);
          return { x: point.x, y: point.y };
        });
      await page.mouse.move(p.x, p.y);
    }
    const probe = page.getByTestId("structure-probe");
    await expect(probe).toBeVisible();
    await expect(page.getByTestId("probe-guide")).toHaveAttribute(
      "stroke",
      "white",
    );
    await expect(probe).toContainText(
      type === "column" ? "N de calcul" : "M max",
    );
    if (type === "beam-size") await expect(probe).toContainText("M min");
    if (info.project.name !== "mobile") {
      await page.keyboard.press("1");
      await expect(
        page.getByLabel("Position · m", { exact: true }),
      ).toBeVisible();
    }
    await page.getByLabel("Position · m", { exact: true }).fill("1,2");
    await page.getByLabel("Position · m", { exact: true }).press("Enter");
    await expect(probe).toHaveAttribute("data-station", "1.2");
    // Position and force labels must remain separately readable on a column.
    const labels = await probe.locator("rect").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
    expect(labels.length).toBeGreaterThanOrEqual(2);
    expect(
      labels[0].right <= labels[1].left ||
        labels[1].right <= labels[0].left ||
        labels[0].bottom <= labels[1].top ||
        labels[1].bottom <= labels[0].top,
    ).toBe(true);
    if (info.project.name === "mobile")
      await page
        .getByRole("button", { name: "Modifier la position", exact: true })
        .click();
    const input = page.getByLabel("Position · m", { exact: true });
    await input.fill("999");
    await input.press("Enter");
    await expect(
      page.getByRole("tooltip").filter({ hasText: /./ }),
    ).toBeVisible();
    await expect(probe).toHaveAttribute("data-station", "1.2");
    await page
      .getByRole("button", { name: "Fermer la lecture", exact: true })
      .click();
    await parameters(page);
    const d = page.getByRole("dialog");
    await d
      .getByLabel(type === "column" ? "Hauteur libre l" : "Portée nue L1", {
        exact: true,
      })
      .fill(type === "column" ? "3,2" : "5");
    await d
      .getByRole("button", { name: "Appliquer les paramètres", exact: true })
      .click();
    await expect(page.locator(".rc-workspace-status")).toContainText(
      "Calcul non actualisé",
    );
    await expect(probe).toHaveCount(0);
    await expect(axes).toHaveCount(0);
  });
