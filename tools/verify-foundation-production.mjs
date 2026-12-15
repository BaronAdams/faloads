/** Verify the built footing project, offline under the actual Tauri CSP, and export its example. */
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { chromium, expect } from "@playwright/test";
import { seedTestArial } from "./test-arial.mjs";
const fixture = JSON.parse(
  readFileSync("tools/fixtures/foundation-example.json", "utf8"),
);
const out = resolve(
  process.env.FOUNDATION_AUDIT_OUTPUT || "work/audit/production",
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
  const url = new URL(req.url, "http://localhost");
  const path = resolve(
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
async function exportNote(page, filename) {
  await page
    .getByRole("button", {
      name: "Préparer la note de calcul",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Préparer la note de calcul",
  });
  for (const radio of await dialog
    .getByRole("radio", { name: "Démarche complète" })
    .all())
    await radio.check();
  const pending = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Générer le PDF", exact: true })
    .click();
  const download = await pending;
  expect(await download.failure()).toBeNull();
  await download.saveAs(resolve(out, filename));
  await expect(dialog).toHaveCount(0);
}
try {
  for (const viewport of [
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
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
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
    await page.goto(url + "/#/new/footing");
    await page.getByLabel("Nom du projet", { exact: true }).fill(fixture.name);
    await page
      .getByRole("button", { name: "Créer l’étude", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Explorer librement", exact: true })
      .click();
    const settings = page.getByRole("dialog", {
      name: "Paramètres · semelle BA",
    });
    const results = page.getByRole("dialog", {
      name: "Résultats · semelle BA",
    });
    const views = page.getByRole("group", { name: "Vues de la semelle" });
    const tab = (name) =>
      settings.getByRole("button", { name, exact: true }).click();
    const open = async (name) => {
      await page
        .getByRole("button", { name: "Paramètres", exact: true })
        .click();
      await tab(name);
    };
    const run = () =>
      page
        .getByRole("button", { name: "Lancer le calcul", exact: true })
        .click();
    const apply = () =>
      settings
        .getByRole("button", { name: "Appliquer les paramètres" })
        .click();
    const closeResults = async () => {
      await results
        .getByRole("button", { name: "Fermer les résultats" })
        .click();
      await expect(page.locator(".rc-results-sheet")).toHaveCount(0);
    };
    const fill = async (labels) => {
      for (const label of labels)
        await settings
          .getByLabel(label, { exact: true })
          .fill(
            String(
              { ...fixture.inputs, ...fixture.characteristicActions }[label],
            ),
          );
    };
    await open("Géométrie");
    await fill([
      "Largeur B",
      "Longueur L",
      "Poteau b suivant B",
      "Poteau ℓ suivant L",
      "Hauteur h",
    ]);
    await tab("Actions");
    await fill([
      "Charge permanente G",
      "Charge d’exploitation Q",
      "Coefficient quasi-permanent ψ₂",
      "Remblai permanent",
    ]);
    await tab("Armatures");
    await settings.getByLabel("Diamètre HA (mm)", { exact: true }).click();
    await page
      .getByRole("option", { name: fixture.diameter, exact: true })
      .click();
    await fill(["Enrobage nominal", "Granulat maximal"]);
    await tab("Terrain");
    await settings
      .getByLabel("Tassement à l’ELS quasi-permanent", { exact: true })
      .click();
    await page
      .getByRole("option", {
        name: "Méthode pressiométrique Ménard",
        exact: true,
      })
      .click();
    await settings
      .getByLabel("Données du rapport de sol", { exact: true })
      .click();
    await page
      .getByRole("option", { name: fixture.soilMode, exact: true })
      .click();
    await fill([
      "q₀ après travaux sans semelle",
      "Contrainte effective avant travaux",
      "Module Ec",
      "Module Ed",
      "Coefficient α",
      "Tassement admissible",
      "Pression limite p*le",
      "Facteur kp",
      "Profondeur de la base D",
      "Encastrement équivalent De",
    ]);
    await page
      .getByText("Couches du terrain et essais (0)", { exact: true })
      .click();
    for (const [index, layer] of fixture.layers.entries()) {
      const n = index + 1;
      await page
        .getByRole("button", { name: "Ajouter une couche de terrain" })
        .click();
      for (const [name, value] of Object.entries({
        ["Nature de la couche " + n]: layer.name,
        ["Épaisseur couche " + n]: layer.thickness,
        ["Poids volumique couche " + n]: layer.weight,
        ["Pression limite nette couche " + n]: layer.pressure,
        ["Module Ménard couche " + n]: layer.modulus,
        ["Résistance de pointe couche " + n]: layer.cone,
        ["Référence d’essai couche " + n]: layer.testRef,
      }))
        await page.getByLabel(name, { exact: true }).fill(String(value));
    }
    await page
      .getByText(`Couches du terrain et essais (${fixture.layers.length})`, {
        exact: true,
      })
      .click();
    const referenceLabels = {
      "Référence des paramètres du sol":
        "Paramètres du sol confirmés par l’étude géotechnique",
      "Justification de la stabilité et des autres états limites":
        "Stabilité générale et autres états limites justifiés",
      "Justification des tassements différentiels et des rotations":
        "Tassements différentiels et rotations justifiés",
    };
    for (const oldLabel of Object.keys(fixture.references)) {
      const checkbox = page.getByLabel(referenceLabels[oldLabel], {
        exact: true,
      });
      await checkbox.check();
      const group = page.locator(".geo-confirmation").filter({ has: checkbox });
      await group
        .getByRole("button", {
          name: "Référence du justificatif (facultative)",
          exact: true,
        })
        .click();
      await group
        .locator("input:not([type=checkbox])")
        .fill(
          "Cas fictif S2 · justification favorable supposée pour la démonstration",
        );
      await group.locator("input:not([type=checkbox])").press("Tab");
    }

    await page.screenshot({
      animations: "disabled",
      path: resolve(out, `semelle-parametres-${viewport.width}.png`),
    });
    await apply();
    await run();
    await expect(
      results.getByText("Passage au BA autorisé pour les données étudiées."),
    ).toBeVisible();
    await results
      .getByRole("button", { name: "Ferraillage BA", exact: true })
      .click();
    for (const sense of ["B", "L"])
      await results
        .getByRole("button", {
          name: "Détail des armatures · sens " + sense,
          exact: true,
        })
        .click();
    await expect(results.getByText("As proposé", { exact: true })).toHaveCount(
      2,
    );
    await expect(results.getByText("Deux crochets à 90°")).toHaveCount(1);
    await expect(
      results.getByText("Barres droites · crochets non requis", {
        exact: true,
      }),
    ).toHaveCount(1);
    await expect(results.locator(".notice.danger")).toHaveCount(0);
    await page.screenshot({
      animations: "disabled",
      path: resolve(out, `semelle-resultats-${viewport.width}.png`),
    });
    await closeResults();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(1);
    await page.screenshot({
      animations: "disabled",
      path: resolve(out, `semelle-${viewport.width}.png`),
    });
    await views.getByRole("button", { name: "Terrain", exact: true }).click();
    await expect(
      page.getByTestId("playground").getByText("Coupe stratigraphique"),
    ).toBeVisible();
    await page.screenshot({
      animations: "disabled",
      path: resolve(out, `semelle-terrain-${viewport.width}.png`),
    });
    await views.getByRole("button", { name: "Armatures", exact: true }).click();
    await expect(
      page.getByTestId("playground").getByText(/2 crochets/),
    ).toBeVisible();
    await page.screenshot({
      animations: "disabled",
      path: resolve(out, `semelle-armatures-${viewport.width}.png`),
    });
    if (viewport.width === 1440) {
      await exportNote(page, "note-semelle-S2.pdf");
      await expect
        .poll(async () =>
          page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("structcalc.workspace.v1"))
                .projects[0].data.foundation.B,
          ),
        )
        .toBe(fixture.inputs["Largeur B"]);
      writeFileSync(
        resolve(out, "semelle-S2.json"),
        JSON.stringify(
          await page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("structcalc.workspace.v1"))
                .projects[0],
          ),
          null,
          2,
        ) + "\n",
      );
    }
    await page.reload();
    await open("Géométrie");
    await expect(settings.getByLabel("Largeur B", { exact: true })).toHaveValue(
      String(fixture.inputs["Largeur B"]).replace(".", ","),
    );
    await settings
      .getByRole("button", { name: "Annuler", exact: true })
      .click();
    await run();
    await expect(results.locator(".notice.danger")).toHaveCount(0);
    await closeResults();
    if (
      viewport.width === 1440 &&
      process.env.FOUNDATION_EXPORT_FAILED === "1"
    ) {
      await open("Terrain");
      await settings.getByLabel("Facteur kp", { exact: true }).fill("0.1");
      await apply();
      await run();
      await expect(
        results.getByText("Calcul BA suspendu.", { exact: true }),
      ).toBeVisible();
      await closeResults();
      await exportNote(page, "controle-non-verifie.pdf");
    }
    await open("Géométrie");
    await settings.getByLabel("Largeur B", { exact: true }).fill("2.5");
    await apply();
    await expect(
      page.getByText("Calcul non actualisé", { exact: true }),
    ).toBeVisible();
    await expect(
      views.getByRole("button", { name: "Armatures", exact: true }),
    ).toBeDisabled();
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
    console.log(
      `PASS footing ${viewport.width}px, offline bundle, Tauri CSP, persistence, stale results${viewport.width === 1440 ? ", PDF and input export" : ""}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
