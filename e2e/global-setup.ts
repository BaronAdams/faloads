import { chromium, type FullConfig } from "@playwright/test";
// Test-only licensed fonts. No project/onboarding state is included.
// @ts-expect-error Node test helper has no declaration file.
import { seedTestArial } from "../tools/test-arial.mjs";
export default async function setup(config: FullConfig) {
  const use = config.projects[0].use;
  const browser = await chromium.launch(use.launchOptions);
  try {
    const page = await browser.newPage();
    await page.goto(use.baseURL!);
    await seedTestArial(page);
    await page.evaluate(() => localStorage.clear());
    await page
      .context()
      .storageState({ indexedDB: true, path: ".cache/e2e-arial.json" });
  } finally {
    await browser.close();
  }
}
