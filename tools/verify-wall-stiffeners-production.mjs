/** Test the actual bundle with the Tauri CSP, including local WASM and PDFs. */
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium, expect } from "@playwright/test";
import { seedTestArial } from "./test-arial.mjs";
const root = resolve("dist"),
  config = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
const csp = config.app.security.csp;
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".wasm": "application/wasm",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".zip": "application/zip",
};
const server = createServer((req, res) => {
  const relative = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    ),
    path = resolve(root, relative === "/" ? "index.html" : "." + relative);
  if (!path.startsWith(root + "/") || !existsSync(path)) {
    res.writeHead(404);
    res.end("Missing asset");
    return;
  }
  res.writeHead(200, {
    "Content-Type": mime[extname(path)] || "text/plain",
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
const out = resolve(
  process.env.RC_AUDIT_OUTPUT || "work/audit/wall-stiffeners",
);
mkdirSync(out, { recursive: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const requested = [];
  page.on("request", (request) => requested.push(request.url()));
  await page.route("**/*", (route) => {
    const target = route.request().url();
    if (
      target.startsWith(url + "/") ||
      target.startsWith("blob:") ||
      target.startsWith("data:")
    )
      return route.continue();
    errors.push("Unexpected network request: " + target);
    return route.abort();
  });
  await page.goto(url);
  await seedTestArial(page);
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  const fixtures =
    process.env.RC_AUDIT_EXAMPLES === "tu"
      ? [
          {
            count: 1,
            code: "VT-01",
            file: "docs/voiles-T-et-U/VT-01.json",
            single: false,
          },
          {
            count: 2,
            code: "VU-01",
            file: "docs/voiles-T-et-U/VU-01.json",
            single: false,
          },
        ]
      : [
          {
            count: 1,
            code: "VR-01",
            file: ".agents/skills/ec2-voile/examples/voile-raidisseurs.json",
            single: true,
          },
          {
            count: 3,
            code: "VR-03",
            file: ".agents/skills/ec2-voile/examples/voile-raidisseurs.json",
            single: false,
          },
        ];
  for (const [caseIndex, fixture] of fixtures.entries()) {
    const { count, code } = fixture;
    await page.goto(`${url}/#/new/wall`);
    await page
      .getByLabel("Nom du projet", { exact: true })
      .fill(`Voile ${code} avec raidisseurs`);
    await page
      .getByRole("button", { name: "Créer l’étude", exact: true })
      .click();
    if (caseIndex === 0)
      await page
        .getByRole("button", { name: "Explorer librement", exact: true })
        .click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("structcalc.workspace.v1"))
              ?.projects.length,
        ),
      )
      .toBe(caseIndex + 1);
    const model = JSON.parse(readFileSync(fixture.file, "utf8"));
    if (fixture.single)
      model.geometry.stiffeners = [model.geometry.stiffeners[2]];
    await page.evaluate((model) => {
      const key = "structcalc.workspace.v1",
        state = JSON.parse(localStorage.getItem(key));
      const id = location.hash.split("/").at(-1),
        project =
          state.projects.find((p) => p.id === id) ?? state.projects.at(-1);
      project.data = model;
      localStorage.setItem(key, JSON.stringify(state));
    }, model);
    writeFileSync(
      resolve(out, `voile-${code}.json`),
      JSON.stringify(model, null, 2) + "\n",
    );
    await page.reload();
    await page
      .getByRole("button", { name: "Lancer le calcul", exact: true })
      .click();
    await expect(page.locator(".wall-study-status")).toContainText(
      "Calcul actualisé",
      { timeout: 120000 },
    );
    await expect(page.locator(".rc-result-body")).toContainText(
      "Armatures réelles",
    );
    await page
      .getByRole("button", { name: "Fermer les résultats", exact: true })
      .click();
    await expect(
      page.locator('svg[aria-label="Voile avec ' + count + ' raidisseurs"]'),
    ).toBeVisible();
    await page.screenshot({
      path: resolve(out, `workspace-${count}.png`),
      animations: "disabled",
    });
    for (const width of [1440, 390])
      for (const theme of ["dark", "light"]) {
        await page.setViewportSize({
          width,
          height: width === 390 ? 844 : 1000,
        });
        await page.evaluate((theme) => {
          const key = "structcalc.workspace.v1",
            state = JSON.parse(localStorage.getItem(key));
          state.theme = theme;
          localStorage.setItem(key, JSON.stringify(state));
        }, theme);
        await page.reload();
        await page
          .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
          .click();
        const dialog = page.getByRole("dialog", {
          name: "Paramètres · voile BA",
        });
        await dialog
          .getByRole("button", { name: "Géométrie", exact: true })
          .click();
        await dialog
          .getByRole("radiogroup", { name: "Géométrie du voile", exact: true })
          .screenshot({
            path: resolve(out, `choices-${count}-${width}-${theme}.png`),
            animations: "disabled",
          });
        await page.screenshot({
          path: resolve(out, `parameters-${count}-${width}-${theme}.png`),
          animations: "disabled",
        });
        await dialog
          .locator(".wall-stiffener-fields")
          .first()
          .scrollIntoViewIfNeeded();
        await page.screenshot({
          path: resolve(out, `stiffener-fields-${count}-${width}-${theme}.png`),
          animations: "disabled",
        });
        await dialog
          .getByRole("button", { name: "Annuler", exact: true })
          .click();
        await page.screenshot({
          path: resolve(out, `geometry-${count}-${width}-${theme}.png`),
          animations: "disabled",
        });
        await page
          .getByRole("button", { name: "Lancer le calcul", exact: true })
          .click();
        await expect(page.locator(".wall-study-status")).toContainText(
          "Calcul actualisé",
          { timeout: 120000 },
        );
        await page
          .getByRole("button", { name: "Fermer les résultats", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Plan de ferraillage", exact: true })
          .click();
        const select = page.getByRole("combobox", {
          name: "Planche de ferraillage",
          exact: true,
        });
        await expect(select.locator("option")).toHaveCount(count === 3 ? 2 : 1);
        await page.screenshot({
          path: resolve(out, `plan-${count}-${width}-${theme}.png`),
          animations: "disabled",
        });
        await select.selectOption("0");
        await page.screenshot({
          path: resolve(out, `plan-last-${count}-${width}-${theme}.png`),
          animations: "disabled",
        });
        await page
          .getByRole("region", {
            name: "Schéma du voile BA et de ses nappes",
            exact: true,
          })
          .getByRole("button", { name: "Géométrie", exact: true })
          .click();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        ).toBe(true);
      }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page
      .getByRole("button", { name: "Lancer le calcul", exact: true })
      .click();
    await expect(page.locator(".wall-study-status")).toContainText(
      "Calcul actualisé",
      { timeout: 120000 },
    );
    await page
      .getByRole("button", { name: "Fermer les résultats", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Préparer la note de calcul", exact: true })
      .click();
    const download = page.waitForEvent("download", { timeout: 180000 });
    await page
      .getByRole("button", { name: "Générer le PDF", exact: true })
      .click();
    const pdf = await download.catch(async (error) => {
      console.error("PDF errors", errors);
      console.error("Alerts", await page.getByRole("alert").allTextContents());
      throw error;
    });
    expect(await pdf.failure()).toBeNull();
    const path = resolve(out, `note-voile-${code}.pdf`);
    await pdf.saveAs(path);
    const info = execFileSync(
      "pdfinfo",
      ["-f", "1", "-l", "100", "-box", path],
      { encoding: "utf8" },
    );
    expect((info.match(/size:\s+841\.89 x 595\.28/g) || []).length).toBe(
      count === 3 ? 2 : 1,
    );
    const prose = execFileSync("pdftotext", [path, "-"], { encoding: "utf8" });
    expect(prose).not.toMatch(
      /\b(skill|moteur|adaptateur|Jean Roux|implémentation)\b|Source pédagogique|cours pp|du cours/i,
    );
    await expect(page.getByRole("dialog")).toHaveCount(0);
    console.log("PASS packaged CSP, local WASM, geometry and PDF:", count);
  }
  expect(
    requested.some((url) => url.endsWith("/ec2-voile/scripts/stiffeners.py")),
  ).toBe(true);
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
