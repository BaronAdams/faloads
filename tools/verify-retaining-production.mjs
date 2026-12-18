/** Exercise the built offline package with the shipped Tauri CSP. No external requests allowed. */
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { chromium, expect } from "@playwright/test";
import { seedTestArial } from "./test-arial.mjs";
const fixture = JSON.parse(
  readFileSync("tools/fixtures/retaining-example.json", "utf8"),
);
const out = resolve(
  process.env.RETAINING_AUDIT_OUTPUT || "work/audit/retaining",
);
mkdirSync(out, { recursive: true });
const root = resolve("dist"),
  csp = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")).app
    .security.csp;
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
};
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost"),
    path = resolve(
      root,
      url.pathname === "/"
        ? "index.html"
        : "." + decodeURIComponent(url.pathname),
    );
  if (!path.startsWith(root + "/") || !existsSync(path)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": mime[extname(path)] || "application/octet-stream",
    "Content-Security-Policy": csp,
  });
  res.end(readFileSync(path));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox"],
});
async function exportNote(page, name) {
  await page
    .getByRole("button", { name: "Préparer la note de calcul", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Préparer la note de calcul",
  });
  const pending = page.waitForEvent("download", { timeout: 180000 });
  await dialog
    .getByRole("button", { name: "Générer le PDF", exact: true })
    .click();
  const download = await pending;
  expect(await download.failure()).toBeNull();
  await download.saveAs(resolve(out, name));
  if (name !== "mur-defavorable.pdf") {
    const pages = (
      readFileSync(resolve(out, name))
        .toString("latin1")
        .match(/\/Type\s*\/Page\b/g) || []
    ).length;
    expect(pages).toBeGreaterThan(0);
    expect(pages).toBeLessThanOrEqual(30);
  }
  await expect(dialog).toHaveCount(0);
}
try {
  for (const viewport of process.env.RETAINING_DESKTOP_ONLY
    ? [{ width: 1440, height: 1000 }]
    : [
        { width: 1440, height: 1000 },
        { width: 390, height: 844 },
      ]) {
    const context = await browser.newContext({
      viewport,
      acceptDownloads: true,
    });
    const page = await context.newPage(),
      errors = [],
      external = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const request = route.request().url();
      if (
        request.startsWith(url) ||
        request.startsWith("data:") ||
        request.startsWith("blob:")
      )
        return route.continue();
      external.push(request);
      return route.abort();
    });
    await page.goto(url);
    await seedTestArial(page);
    await page.getByRole("button", { name: "Passer la présentation" }).click();
    await page.goto(url + "/#/new/retaining");
    await page.getByLabel("Nom du projet", { exact: true }).fill(fixture.name);
    await page
      .getByRole("button", { name: "Créer l’étude", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Explorer librement", exact: true })
      .click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("structcalc.workspace.v1")).projects
              .length,
        ),
      )
      .toBe(1);
    const current = page.url();
    const replace = async (data) => {
      await page.evaluate((model) => {
        const key = "structcalc.workspace.v1",
          w = JSON.parse(localStorage.getItem(key));
        w.projects[0].data = model;
        localStorage.setItem(key, JSON.stringify(w));
      }, data);
      await page.reload();
      await expect(page.getByTestId("retaining-study")).toBeVisible();
    };
    const compute = async () => {
      await page
        .getByRole("button", { name: "Lancer le calcul", exact: true })
        .click();
      await expect(page.locator(".wall-study-status")).toContainText(
        "Calcul actualisé",
        { timeout: 120000 },
      );
      return page.getByRole("dialog", {
        name: "Résultats · mur de soutènement BA",
      });
    };
    await replace(fixture.data);
    let results = await compute();
    await expect(
      results
        .getByRole("row")
        .filter({ hasText: "Contrôles géotechniques calculés" })
        .getByText("Vérifié", { exact: true }),
    ).toBeVisible();
    await expect(results).toContainText("Voile · z = 0 m");
    await results.getByRole("button", { name: "Fermer les résultats" }).click();
    await page.screenshot({
      path: resolve(out, `mur-${viewport.width}.png`),
      animations: "disabled",
      fullPage: true,
    });
    await exportNote(page, `mur-${viewport.width}.pdf`);
    if (viewport.width === 1440) {
      for (const type of ["l", "gravity", "counterfort"]) {
        const data = structuredClone(fixture.data);
        data.geometry.type = type;
        if (type === "l") Object.assign(data.geometry, { toe: 0, heel: 3.1 });
        if (type === "gravity")
          Object.assign(data.geometry, {
            stem: 1.3,
            top: 0.5,
            toe: 0.5,
            heel: 0.8,
          });
        await replace(data);
        results = await compute();
        await expect(
          results
            .getByRole("row")
            .filter({ hasText: "Contrôles géotechniques calculés" })
            .getByText("Vérifié", { exact: true }),
        ).toBeVisible();
        await expect(results).toContainText("Armatures");
        await results
          .getByRole("button", { name: "Fermer les résultats" })
          .click();
        await exportNote(page, `mur-${type}.pdf`);
      }
      const failed = structuredClone(fixture.data);
      failed.soil.delta = 5;
      await replace(failed);
      results = await compute();
      await expect(results).toContainText(
        "Suspendu : compléter la géotechnique",
      );
      await results
        .getByRole("button", { name: "Fermer les résultats" })
        .click();
      await exportNote(page, "mur-defavorable.pdf");
      // Explicitly force the worker fallback used by WebViews lacking module workers.
      await page.route("**/assets/rc-worker*", (route) => route.abort());
      await replace(fixture.data);
      results = await compute();
      await expect(
        results
          .getByRole("row")
          .filter({ hasText: "Contrôles géotechniques calculés" })
          .getByText("Vérifié", { exact: true }),
      ).toBeVisible();
    }
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
    writeFileSync(
      resolve(out, `audit-${viewport.width}.json`),
      JSON.stringify(
        { viewport, url: current, errors, external, offline: true, csp: true },
        null,
        2,
      ),
    );
    await context.close();
  }
  console.log(
    `Mur BA : ${process.env.RETAINING_DESKTOP_ONLY ? "desktop" : "desktop/mobile"}, quatre types, suspension, PDF Arial/LaTeX et repli sans worker vérifiés hors réseau sous CSP Tauri.`,
  );
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
