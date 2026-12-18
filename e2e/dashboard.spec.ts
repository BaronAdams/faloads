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
    const boxes = await cards.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().top),
    );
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
        .locator(".project-type-card")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      expect(tops.filter((top) => top === tops[0])).toHaveLength(5);
    }
  }
});
