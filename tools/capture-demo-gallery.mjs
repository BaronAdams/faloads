/** Real application captures for all catalog entries, never mockup images.
 * Start Vite first. Output stays in ignored artifacts/ and can be published as
 * release assets; the revision in the manifest identifies the rendered source.
 */
import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { seedTestArial } from "./test-arial.mjs";
const base = process.env.CALISIGMA_PREVIEW_URL || "http://127.0.0.1:1420";
const out = "artifacts/demo-public";
for (const folder of ["desktop", "mobile", "notes"])
  mkdirSync(`${out}/${folder}`, { recursive: true });
const only = process.env.CALISIGMA_CAPTURE_ONLY?.split(",");
const captureModes = process.env.CALISIGMA_CAPTURE_MODE
  ? [process.env.CALISIGMA_CAPTURE_MODE === "mobile"]
  : [false, true];
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const manifest = {
  application: "CaliSigma Structural",
  revision,
  generatedAt: new Date().toISOString(),
  capture:
    "Application React réelle ; runtime Tauri simulé pour afficher les layouts natifs dans Chromium.",
  projects: [],
};
try {
  for (const mobile of captureModes) {
    const mode = mobile ? "mobile" : "desktop";
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1600, height: 1000 },
      isMobile: mobile,
      hasTouch: mobile,
      timezoneId: "Africa/Douala",
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript((mobile) => {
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
      if (mobile)
        Object.defineProperty(navigator, "userAgent", {
          value: "Mozilla/5.0 (Linux; Android 15) Mobile",
        });
    }, mobile);
    await page.goto(base);
    await seedTestArial(page);
    const projects = await page.evaluate(async () => {
      const [
        { freshWorkspace },
        { projectDefaults },
        { projectTypes },
        { newFloor },
      ] = await Promise.all([
        import("/src/lib/storage.ts"),
        import("/src/domain/project-defaults.ts"),
        import("/src/domain/projects.ts"),
        import("/src/domain/building.ts"),
      ]);
      const w = freshWorkspace();
      w.onboarding = true;
      w.profile.name = "Bureau d’études — démonstration";
      const names = {
        beam: "Poutre de plancher — analyse",
        frame: "Portique du hall — analyse",
        "column-load": "Poteau P1 — descente de charges",
        "wall-load": "Voile V1 — descente de charges",
        building: "Résidence R+2 — modèle structural",
        column: "Poteau P1 — flexion composée",
        "beam-size": "Poutre B1 — béton armé",
        wall: "Voile V2 — béton armé",
        tie: "Chaînage CH1 — continuité",
        stairs: "Escalier du hall — pré-étude",
        "ground-slab": "Dallage atelier — pré-étude",
        slab: "Plancher haut — pré-étude",
        retaining: "Mur de soutènement — pré-étude",
        footing: "Semelle S1 — pré-étude",
      };
      w.projects = projectTypes.map((t) => {
        const data = projectDefaults(t.id, w.preferences);
        if (t.id === "building") {
          data.floors = [newFloor("RDC"), newFloor("R+1"), newFloor("R+2")];
          for (const f of data.floors)
            for (const n of Object.values(f.nodes)) {
              n.b = 30;
              n.h = 30;
            }
        }
        if (t.id === "column") {
          data.section.b_cm = 60;
          data.section.h_cm = 35;
          data.geometry.l_m = 5;
          data.loads.mode = "direct";
          data.loads.self_weight = false;
          data.loads.direct.NEd_kN = 990;
          data.loads.direct.y.M_mid_kNm = 200;
        }
        if (t.id === "beam-size") {
          data.section.bw_cm = 40;
          data.analysis.construction = "monolithic";
          data.analysis.redistribution = true;
          data.spans.push({
            ...structuredClone(data.spans[0]),
            id: "demo-span-2",
            name: "Travée 2",
            q_kN_m: 7,
          });
          data.supports.push({
            ...structuredClone(data.supports[0]),
            id: "demo-support-3",
          });
        }
        w.guides[t.id] = { completed: true, step: 99 };
        w.guides[`${t.id}:ec2-v1`] = { completed: true, step: 99 };
        return {
          id: "demo-" + t.id,
          type: t.id,
          name: names[t.id] ?? t.label,
          data,
          updatedAt: new Date().toISOString(),
        };
      });
      localStorage.setItem("structcalc.workspace.v1", JSON.stringify(w));
      return w.projects.map((p) => ({ id: p.id, type: p.type, name: p.name }));
    });
    await page.reload();
    manifest.projects = projects.map((p, index) => ({
      ...p,
      imageDesktop: `desktop/${String(index + 1).padStart(2, "0")}-${p.type}.png`,
      imageMobile: `mobile/${String(index + 1).padStart(2, "0")}-${p.type}.png`,
      scope: ["stairs", "ground-slab", "slab", "retaining", "footing"].includes(
        p.type,
      )
        ? "Pré-étude / estimation : pas un dimensionnement BA complet."
        : "Module de calcul",
    }));
    for (const [index, p] of projects.entries()) {
      if (only && !only.includes(p.type)) continue;
      console.log("CAPTURE", mode, p.type);
      await page.goto(`${base}/#/project/${p.id}`);
      await expect(page.locator(".project-header")).toBeVisible();
      await expect(page.locator(".guide-coach")).toHaveCount(0);
      if (!mobile) await expect(page.locator(".desktop-menubar")).toBeVisible();
      if (["beam", "frame"].includes(p.type)) {
        await page
          .getByRole("button", { name: "Calculer", exact: true })
          .click();
        await expect(page.locator(".canvas-result-status")).toContainText(
          "Calcul actualisé",
          { timeout: 120000 },
        );
      }
      if (p.type === "building") {
        await page
          .getByRole("button", { name: "Calculer le bâtiment", exact: true })
          .click();
        await expect(page.locator(".canvas-result-status")).toContainText(
          "Calcul actualisé",
          { timeout: 120000 },
        );
        await page
          .getByRole("button", { name: "Revenir au schéma", exact: true })
          .click();
      }
      if (["column-load", "wall-load"].includes(p.type))
        await page
          .getByRole("button", { name: "Suivant", exact: true })
          .click();
      if (["column", "beam-size"].includes(p.type)) {
        await page
          .getByRole("button", {
            name: "Calculer le dimensionnement",
            exact: true,
          })
          .click();
        await expect(page.locator(".rc-workspace-status")).toContainText(
          "Calcul actualisé",
          { timeout: 120000 },
        );
      }
      if (["wall", "tie"].includes(p.type)) {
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
      }
      const file = `${String(index + 1).padStart(2, "0")}-${p.type}.png`;
      await page.locator(".project-header-toolbar").evaluateAll((elements) =>
        elements.forEach((el) => {
          el.scrollLeft = 0;
        }),
      );
      await page.mouse.move(0, 0);
      await page.waitForTimeout(300);
      await page.screenshot({
        path: `${out}/${mode}/${file}`,
        fullPage: ![
          "beam",
          "frame",
          "building",
          "beam-size",
          "column",
          "column-load",
          "wall-load",
        ].includes(p.type),
        animations: "disabled",
      });
      if (["column-load", "wall-load"].includes(p.type)) {
        for (let step = 0; step < 2; step++)
          await page
            .getByRole("button", { name: "Suivant", exact: true })
            .click();
        await page
          .getByRole("button", { name: "Calculer les efforts", exact: true })
          .click();
        await expect(page.locator(".calculation-status")).toContainText(
          "Calcul actualisé",
          { timeout: 120000 },
        );
        await page.screenshot({
          path: `${out}/${mode}/${String(index + 1).padStart(2, "0")}-${p.type}-resultats.png`,
          fullPage: true,
          animations: "disabled",
        });
      }
      if (p.type === "building") {
        await page
          .locator(".project-header")
          .getByRole("button", { name: "3D", exact: true })
          .click();
        await page.waitForTimeout(300);
        await page.screenshot({
          path: `${out}/${mode}/05-building-3d.png`,
          animations: "disabled",
        });
      }
      if (["column", "beam-size"].includes(p.type)) {
        await page
          .getByRole("button", { name: "Ouvrir les résultats", exact: true })
          .click();
        await expect(page.getByTestId("rc-results")).toBeVisible();
        await page.screenshot({
          path: `${out}/${mode}/${String(index + 1).padStart(2, "0")}-${p.type}-resultats.png`,
          animations: "disabled",
        });
        await page
          .getByRole("button", { name: "Revenir au schéma", exact: true })
          .click();
      }
      if (!mobile) {
        if (!["column", "beam-size"].includes(p.type)) {
          const bytes = await page.evaluate(async (id) => {
            const [{ reportSteps }, { generateReportPdf }] = await Promise.all([
              import("/src/domain/report.ts"),
              import("/src/lib/report-pdf.ts"),
            ]);
            const project = JSON.parse(
              localStorage.getItem("structcalc.workspace.v1"),
            ).projects.find((p) => p.id === id);
            const selection = Object.fromEntries(
              reportSteps(project.type, project.data).map((s) => [
                s.id,
                "full",
              ]),
            );
            const { prepareReport } = await import("/src/lib/report-export.ts");
            const report = await prepareReport(
              project,
              selection,
              "Démonstration — données illustratives",
            );
            return Array.from(await generateReportPdf(report));
          }, p.id);
          writeFileSync(`${out}/notes/${p.type}.pdf`, new Uint8Array(bytes));
        }
      }
      if (errors.length) throw Error(errors.join("\n"));
    }
    await page.close();
  }
  for (const file of [
    "poteau-compression-simple",
    "poteau-flexion-composee-a",
    "poteau-compression-c",
    "poteau-courbure",
    "poteau-rigidite",
    "poutre-flexion-els",
    "poutre-continue-enveloppes",
  ]) {
    for (const ext of ["pdf", "typ"])
      if (existsSync(`docs/report-detail-preview/${file}.${ext}`))
        copyFileSync(
          `docs/report-detail-preview/${file}.${ext}`,
          `${out}/notes/${file}.${ext}`,
        );
  }
  writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2));
  console.log(
    "OK",
    manifest.projects.length,
    "types au catalogue ; modes capturés :",
    captureModes.map((mobile) => (mobile ? "mobile" : "desktop")).join(", "),
  );
} finally {
  await browser.close();
}
