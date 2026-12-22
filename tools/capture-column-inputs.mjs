import { chromium, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
const out = process.env.COLUMN_REVIEW_OUT || "work/audit/column-inputs";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const [name, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
  ]) {
    const context = await browser.newContext({
        viewport: { width, height },
        isMobile: name === "mobile",
        storageState: ".cache/e2e-arial.json",
      }),
      page = await context.newPage();
    await page.goto("http://127.0.0.1:1420");
    await page.getByRole("button", { name: "Passer la présentation" }).click();
    await page.evaluate(async () => {
      const { rcColumnDefaults } = await import("/src/domain/rc/model.ts");
      const m = rcColumnDefaults();
      m.loads.actions.forEach(
        (a) => (a.eccentricity_m = { y: 0.07, z: -0.03 }),
      );
      m.loads.actions[0].transverse = [
        { id: "h1", type: "point", plane: "y", F_kN: 30, z_m: 1.8, q_kN_m: 0 },
        {
          id: "h2",
          type: "uniform",
          plane: "z",
          q_kN_m: -1.5,
          F_kN: 0,
          z_m: 0,
        },
      ];
      const ws = JSON.parse(localStorage.getItem("structcalc.workspace.v1"));
      ws.projects = [
        {
          id: "input-capture",
          type: "column",
          name: "Poteau — saisie illustrée",
          updatedAt: new Date().toISOString(),
          data: m,
        },
      ];
      localStorage.setItem("structcalc.workspace.v1", JSON.stringify(ws));
    });
    await page.goto("http://127.0.0.1:1420/#/project/input-capture");
    await page.reload();
    await page
      .getByRole("button", { name: "Explorer librement", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished));
    });
    await dialog.getByRole("button", { name: "Actions", exact: true }).click();
    const fig = dialog.locator("figure").first();
    await (
      name === "mobile" ? fig.locator(".rc-action-views > svg").first() : fig
    ).scrollIntoViewIfNeeded();
    await expect(fig).toBeVisible();
    await page.screenshot({ path: `${out}/${name}-forces.png` });
    if (name === "mobile") {
      await fig
        .locator(".rc-action-views > svg")
        .nth(1)
        .evaluate((el) => {
          const body = el.closest(".rc-parameter-body");
          body.scrollTop +=
            el.getBoundingClientRect().top -
            body.getBoundingClientRect().top -
            8;
        });
      await page.screenshot({ path: `${out}/${name}-forces-plan.png` });
    }
    await page.evaluate(() => {
      const ws = JSON.parse(localStorage.getItem("structcalc.workspace.v1"));
      ws.theme = "light";
      localStorage.setItem("structcalc.workspace.v1", JSON.stringify(ws));
    });
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await page
      .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
      .click();
    await page.getByRole("dialog").evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished));
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Actions", exact: true })
      .click();
    const lightFigure = page.getByRole("dialog").locator("figure").first();
    await (
      name === "mobile"
        ? lightFigure.locator(".rc-action-views > svg").first()
        : lightFigure
    ).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${name}-forces-light.png` });
    if (name === "mobile") {
      await lightFigure
        .locator(".rc-action-views > svg")
        .nth(1)
        .evaluate((el) => {
          const body = el.closest(".rc-parameter-body");
          body.scrollTop +=
            el.getBoundingClientRect().top -
            body.getBoundingClientRect().top -
            8;
        });
      await page.screenshot({ path: `${out}/${name}-forces-plan-light.png` });
    }
    await context.close();
  }
} finally {
  await browser.close();
}
