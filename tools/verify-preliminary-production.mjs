/** Render automatic sizing on the built package under the desktop CSP, offline. */
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { chromium, expect } from "@playwright/test";
const root = resolve("dist"),
  out = resolve(".impeccable/review/preliminary");
mkdirSync(out, { recursive: true });
const csp = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8")).app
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
  const relative = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    ),
    path = resolve(root, relative === "/" ? "index.html" : "." + relative);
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
const failures = [],
  measurements = [];
try {
  for (const width of [1440, 390])
    for (const theme of ["dark", "light"]) {
      const context = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 1000 },
        isMobile: width === 390,
        hasTouch: width === 390,
      });
      await context.addInitScript((phone) => {
        Object.assign(window, {
          isTauri: true,
          __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => {} },
          __TAURI_INTERNALS__: {
            transformCallback: () => 1,
            unregisterCallback: () => {},
            invoke: async (cmd, args) => {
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
      }, width === 390);
      const page = await context.newPage();
      page.on("pageerror", (e) => failures.push(e.message));
      await page.route("**/*", (route) => {
        const u = route.request().url();
        if (
          u.startsWith(url + "/") ||
          u.startsWith("data:") ||
          u.startsWith("blob:")
        )
          return route.continue();
        failures.push("External request: " + u);
        return route.abort();
      });
      await page.goto(url);
      await page
        .getByRole("button", { name: "Passer la présentation" })
        .click();
      await page.evaluate((theme) => {
        const key = "structcalc.workspace.v1",
          s = JSON.parse(localStorage.getItem(key));
        s.theme = theme;
        localStorage.setItem(key, JSON.stringify(s));
      }, theme);
      await page.reload();
      for (const type of [
        "column",
        "beam-size",
        "wall",
        "footing",
        "retaining",
        "slab",
        "stairs",
      ]) {
        if (
          process.env.PRELIMINARY_CAPTURE_ONLY &&
          process.env.PRELIMINARY_CAPTURE_ONLY !== `${type}-${width}-${theme}`
        )
          continue;
        await page.goto(`${url}/#/new/${type}`);
        await page
          .getByLabel("Nom du projet", { exact: true })
          .fill(`Pré-étude ${type}`);
        await page
          .getByRole("button", { name: "Créer l’étude", exact: true })
          .click();
        await expect(
          page.getByRole("button", { name: "Explorer librement", exact: true }),
        ).toBeVisible();
        await page
          .getByRole("button", { name: "Explorer librement", exact: true })
          .click();
        if (!["slab", "stairs"].includes(type))
          await page
            .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
            .click();
        const scope = ["slab", "stairs"].includes(type)
          ? page
          : page.getByRole("dialog");
        const settle = () =>
          page.evaluate(async () => {
            await document.fonts.ready;
            const surface =
              document.querySelector('[role="dialog"]') ??
              document.documentElement;
            await Promise.allSettled(
              surface
                .getAnimations({ subtree: true })
                .filter((a) => a.effect?.getTiming().iterations !== Infinity)
                .map((a) => a.finished),
            );
            await new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            );
          });
        await settle();
        if (type === "footing") {
          await scope
            .getByRole("checkbox", {
              name: "Prédimensionner automatiquement",
              exact: true,
            })
            .check();
          await expect(scope.getByRole("alert")).toContainText(
            "résistance du terrain",
          );
          await settle();
          await page.screenshot({
            path: resolve(out, `footing-${width}-${theme}-error.png`),
            animations: "disabled",
            fullPage: true,
          });
          await scope
            .getByRole("button", { name: "Terrain", exact: true })
            .click();
          await scope
            .getByLabel("Résistance nette qnet", { exact: true })
            .fill("900");
          await scope
            .getByRole("button", { name: "Géométrie", exact: true })
            .click();
        }
        await scope
          .getByRole("checkbox", {
            name: "Prédimensionner automatiquement",
            exact: true,
          })
          .check();
        const label = {
          column: "Largeur b",
          "beam-size": "Hauteur totale h",
          wall: "Épaisseur t",
          footing: "Largeur B",
          retaining: "Épaisseur du voile en pied",
          slab: "Épaisseur de dalle",
          stairs: "Épaisseur de paillasse",
        }[type];
        await expect(
          scope.getByLabel(label, { exact: true }),
        ).not.toBeEditable();
        await expect(scope.getByRole("alert")).toHaveCount(0);
        await settle();
        const data = await page.evaluate(() => ({
          width: innerWidth,
          document: document.documentElement.scrollWidth,
          dialogs: [...document.querySelectorAll('[role="dialog"]')].map(
            (e) => {
              const r = e.getBoundingClientRect();
              return {
                left: r.left,
                right: r.right,
                top: r.top,
                bottom: r.bottom,
              };
            },
          ),
          fields: [...document.querySelectorAll("input[readonly]")].map(
            (e) => ({ label: e.getAttribute("aria-label"), value: e.value }),
          ),
        }));
        expect(data.document).toBeLessThanOrEqual(width + 1);
        expect(data.fields.length).toBeGreaterThan(0);
        measurements.push({ type, width, theme, ...data });
        await page.screenshot({
          path: resolve(out, `${type}-${width}-${theme}.png`),
          animations: "disabled",
          fullPage: true,
        });
        if (type === "column") {
          await scope
            .getByRole("checkbox", {
              name: "Prédimensionner automatiquement",
              exact: true,
            })
            .uncheck();
          await expect(scope.getByLabel(label, { exact: true })).toBeEditable();
          await settle();
          await page.screenshot({
            path: resolve(out, `column-${width}-${theme}-manual.png`),
            animations: "disabled",
            fullPage: true,
          });
        }
        console.log("PASS sizing render:", type, width, theme);
      }
      await context.close();
    }
  expect(failures).toEqual([]);
  writeFileSync(
    resolve(
      out,
      process.env.PRELIMINARY_CAPTURE_ONLY
        ? `measurements-${process.env.PRELIMINARY_CAPTURE_ONLY}.json`
        : "measurements.json",
    ),
    JSON.stringify(measurements, null, 2),
  );
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
