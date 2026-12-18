import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
});

test("compact choices keep descriptions available with mouse and keyboard", async ({
  page,
}, info) => {
  const cards = page.locator(".project-type-card");
  await expect(cards).toHaveCount(14);
  const footing = page.getByRole("link", {
    name: "Semelle de fondation",
    exact: true,
  });
  if (info.project.name === "mobile") {
    const description = footing.locator(".project-card-description");
    await expect(description).toBeVisible();
    expect(
      await description.evaluate((el) => getComputedStyle(el).clipPath),
    ).toBe("none");
    await footing.tap();
  } else {
    const boxes = await page
      .getByRole("region", { name: "Dimensionnement Béton Armé", exact: true })
      .locator(".project-type-card")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(boxes.filter((top) => top === boxes[0])).toHaveLength(6);
    await footing.hover();
    const details = page.locator(".project-card-details");
    await expect(details).toBeVisible();
    await expect(details).toContainText("Portance EC7 et ferraillage EC2");
    await details.hover();
    await expect(details).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);
    await page.mouse.move(0, 0);
    await footing.focus();
    await expect(details).toBeVisible();
    await expect(footing).toHaveAccessibleDescription(/Portance EC7/);
    await page.keyboard.press("Escape");
    await expect(details).toHaveCount(0);
    await page.keyboard.press("Enter");
  }
  await expect(page.getByRole("dialog")).toContainText(
    "Comment s’appelle votre étude",
  );
});

test("catalogue adapts without overflow and retains five columns at 1280 px", async ({
  page,
}, info) => {
  const widths =
    info.project.name === "desktop" ? [1280, 1024, 768, 320] : [390, 320];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".project-type-card")).toHaveCount(14);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    if (width === 1280) {
      const tops = await page
        .getByRole("region", {
          name: "Dimensionnement Béton Armé",
          exact: true,
        })
        .locator(".project-type-card")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      expect(tops.filter((top) => top === tops[0])).toHaveLength(5);
    }
  }
});

test("categories and incomplete rows always start at the left, including filtered results", async ({
  page,
}) => {
  const categories = [
    ["Analyse structurale", 2],
    ["Descente de charges", 3],
    ["Dimensionnement Béton Armé", 9],
  ] as const;
  await expect(page.locator(".project-catalog-choices h2")).toHaveText(
    categories.map(([name]) => name),
  );
  for (const [name, count] of categories) {
    const section = page.getByRole("region", { name, exact: true });
    await expect(section.locator(".project-type-card")).toHaveCount(count);
    const grid = await section.locator(".project-type-grid").boundingBox();
    const cards = await section
      .locator(".project-type-card")
      .evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width };
        }),
      );
    const rowStarts = cards.filter(
      (card, index) => index === 0 || card.y !== cards[index - 1].y,
    );
    for (const card of rowStarts)
      expect(Math.abs(card.x - grid!.x)).toBeLessThan(1);
    for (const card of cards)
      expect(Math.abs(card.width - cards[0].width)).toBeLessThan(1);
  }
  await page
    .getByRole("textbox", { name: "Rechercher un type de projet" })
    .fill("semelle");
  await expect(page.locator(".project-catalog-choices")).toHaveCount(1);
  const section = page.getByRole("region", {
    name: "Dimensionnement Béton Armé",
    exact: true,
  });
  await expect(section.locator(".project-type-card")).toHaveCount(1);
  const grid = await section.locator(".project-type-grid").boundingBox();
  const card = await section.locator(".project-type-card").boundingBox();
  expect(Math.abs(card!.x - grid!.x)).toBeLessThan(1);
  expect(card!.width).toBeLessThan(grid!.width / 1.5);
});
