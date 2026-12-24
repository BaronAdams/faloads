/** Test the actual bundle with the Tauri CSP, including local WASM and PDFs. */
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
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
const out = resolve(process.env.RC_AUDIT_OUTPUT || "work/audit/rc");
mkdirSync(out, { recursive: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await seedTestArial(page);
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  for (const type of (
    process.env.RC_AUDIT_TYPES || "column,beam-size,wall,tie"
  ).split(",")) {
    await page.goto(`${url}/#/new/${type}`);
    await page
      .getByLabel("Nom du projet", { exact: true })
      .fill(`Production EC2 ${type}`);
    await page
      .getByRole("button", { name: "Créer l’étude", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Explorer librement", exact: true })
      .click();
    if (type === "beam-size") {
      await page
        .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
        .click();
      const dialog = page.getByRole("dialog");
      await dialog
        .getByRole("button", { name: "Méthode", exact: true })
        .click();
      await dialog
        .getByRole("combobox", {
          name: "Liaison de la poutre aux appuis",
          exact: true,
        })
        .click();
      await page
        .getByRole("option", { name: "Poutre posée", exact: true })
        .click();
      await dialog
        .getByRole("button", { name: "Appliquer les paramètres", exact: true })
        .click();
    }
    if (type === "column") {
      await page
        .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
        .click();
      const form = page.getByRole("dialog");
      await form
        .getByRole("button", { name: "Armatures", exact: true })
        .click();
      for (const phi of [12, 14, 20, 25, 32])
        await form
          .getByRole("checkbox", { name: `HA${phi}`, exact: true })
          .uncheck();
      await form
        .getByRole("button", { name: "Appliquer les paramètres", exact: true })
        .click();
    }
    const wallStudy = ["wall", "tie"].includes(type);
    await page
      .getByRole("button", {
        name: wallStudy ? "Lancer le calcul" : "Calculer le dimensionnement",
        exact: true,
      })
      .click();
    await expect(
      page.locator(wallStudy ? ".wall-study-status" : ".rc-workspace-status"),
    ).toContainText("Calcul actualisé", { timeout: 120000 });
    if (wallStudy) {
      await expect(page.locator(".rc-result-body")).toContainText(
        "Armatures réelles",
      );
      await page
        .getByRole("button", { name: "Fermer les résultats", exact: true })
        .click();
    } else {
      await page
        .getByRole("button", { name: "Ouvrir les résultats", exact: true })
        .click();
      await expect(page.getByTestId("rc-results")).toContainText(
        type === "column" ? "4 HA16" : "2 HA16",
      );
      await page
        .getByRole("button", { name: "Revenir au schéma", exact: true })
        .click();
    }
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
    const path = resolve(out, `note-${type}.pdf`);
    await pdf.saveAs(path);
    const prose = execFileSync("pdftotext", [path, "-"], { encoding: "utf8" });
    expect(prose).not.toMatch(
      /\b(skill|moteur|adaptateur|Jean Roux|implémentation)\b|Source pédagogique|cours pp|du cours/i,
    );
    await expect(page.getByRole("dialog")).toHaveCount(0);
    console.log("PASS packaged CSP, offline WASM and PDF:", type);
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
