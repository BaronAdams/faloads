/** A ten-bar fixture proves that required intermediate ties have real hooks. */
import { chromium, expect } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
const out = process.env.COLUMN_REVIEW_OUT || "work/audit/column-gq";
mkdirSync(out, { recursive: true });
const model = JSON.parse(readFileSync(out + "/PC-210.json", "utf8"));
model.preliminary.enabled = false;
model.section.b_cm = 60;
model.section.h_cm = 45;
model.loads.actions[0].N_kN = 600;
model.loads.actions[1].N_kN = 100;
model.detailing.mode = "verify";
model.detailing.bars = { phi: 16, phi_i: 16, k: 5, m: 0, n: 10 };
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
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: name === "mobile",
    });
    await page.goto("http://127.0.0.1:1420");
    await page
      .getByRole("button", { name: "Passer la présentation", exact: true })
      .click();
    await page.evaluate((m) => {
      const ws = JSON.parse(localStorage.getItem("structcalc.workspace.v1"));
      ws.guides["column:ec2-v1"] = { step: 99, completed: true };
      ws.projects = [
        {
          id: "cage-test",
          type: "column",
          name: "Contrôle graphique — dix barres",
          data: m,
          updatedAt: new Date().toISOString(),
        },
      ];
      localStorage.setItem("structcalc.workspace.v1", JSON.stringify(ws));
    }, model);
    await page.goto("http://127.0.0.1:1420/#/project/cage-test");
    await page.reload();
    await page
      .getByRole("button", { name: "Calculer le dimensionnement", exact: true })
      .click();
    await expect(page.locator(".rc-workspace-status")).toContainText(
      "Calcul actualisé",
      { timeout: 120000 },
    );
    const links = page.getByTestId("column-tie-hooks");
    await expect(links.locator("polyline")).toHaveCount(3);
    await expect(page.locator(".rc-page")).toContainText("10 HA16");
    await page.screenshot({ path: out + `/${name}-ten-bar-cage.png` });
    await page.close();
  }
} finally {
  await browser.close();
}
