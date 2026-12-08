/** Reproducible real PDFs, Typst sources and interface captures. */
import { chromium, expect } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { seedTestArial } from "./test-arial.mjs";
const out = "docs/report-detail-preview";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.CALISIGMA_PREVIEW_URL || "http://127.0.0.1:1420";
try {
  const page = await browser.newPage({ timezoneId: "Africa/Douala" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await seedTestArial(page);
  const models = await page.evaluate(async () => {
    const { rcBeamDefaults, rcColumnDefaults } =
      await import("/src/domain/rc/model.ts");
    const beam = rcBeamDefaults();
    beam.analysis.construction = "posed";
    beam.spans[0].g_breakdown = {
      slabs: 5,
      finishes: 1,
      partitions: 2,
      other: 0,
    };
    beam.documentation = {
      reference: "B1",
      level: "R+2",
      grid: "A–B",
      location: "Exemple de note — données illustratives",
      nationalAnnex: "Valeurs recommandées EC2 — annexe du projet à confirmer",
      structuralClass: "S4",
      cminDur_mm: 25,
      titleBlock: {
        organization: "BET — exemple CaliSigma",
        projectTitle: "Résidence — exemple B1",
        projectReference: "EX-2026-042",
        drawnBy: "Ingénieur",
        checkedBy: "Contrôleur",
        revision: "B",
        date: "08/12/2026",
      },
    };

    const continuous = structuredClone(beam);
    continuous.section.bw_cm = 40;
    continuous.spans.push({
      ...structuredClone(continuous.spans[0]),
      id: "span-continuous-2",
      name: "Travée 2",
      q_kN_m: 7,
    });
    continuous.supports.push({
      ...structuredClone(continuous.supports[0]),
      id: "support-continuous-3",
    });
    continuous.documentation.reference = "B2";
    continuous.documentation.titleBlock.projectTitle =
      "Poutre continue — exemple B2";
    const column = rcColumnDefaults();
    column.documentation = {
      reference: "P1",
      level: "R+1",
      grid: "B–2",
      location: "Exemple de note — données illustratives",
      nationalAnnex: "Valeurs recommandées EC2 — annexe à confirmer",
      structuralClass: "S4",
      exposure: "XC1",
      cminDur_mm: 20,
      titleBlock: {
        organization: "BET — exemple CaliSigma",
        projectTitle: "Résidence — exemple P1",
        projectReference: "EX-2026-042",
        drawnBy: "Ingénieur",
        checkedBy: "Contrôleur",
        revision: "B",
        date: "08/12/2026",
      },
    };

    const stiffness = structuredClone(column);
    stiffness.options.second_order_method = "rigidite";
    const compressionSimple = structuredClone(column);
    compressionSimple.section.type = "circ";
    compressionSimple.geometry.l_m = 1.5;
    compressionSimple.geometry.effective = "lengths";
    compressionSimple.geometry.l0y_m = 0.8;
    compressionSimple.geometry.l0z_m = 0.8;
    compressionSimple.loads.mode = "direct";
    compressionSimple.loads.self_weight = false;
    compressionSimple.loads.direct.NEd_kN = 2500;
    const compressed = structuredClone(column);
    compressed.section.b_cm = 40;
    compressed.section.h_cm = 45;
    compressed.geometry.l_m = 2.1;
    compressed.geometry.effective = "lengths";
    compressed.geometry.l0y_m = 1.4;
    compressed.geometry.l0z_m = 1.4;
    compressed.loads.mode = "direct";
    compressed.loads.self_weight = false;
    compressed.loads.direct.NEd_kN = 3380;
    compressed.detailing.lap = false;
    const combined = structuredClone(column);
    combined.section.b_cm = 60;
    combined.section.h_cm = 35;
    combined.geometry.l_m = 5;
    combined.loads.mode = "direct";
    combined.loads.self_weight = false;
    combined.loads.direct.NEd_kN = 990;
    combined.loads.direct.y.M_mid_kNm = 200;
    return [
      [
        "poutre-flexion-els",
        beam,
        "Poutre BA — flexion, effort tranchant et ELS",
      ],
      [
        "poutre-continue-enveloppes",
        continuous,
        "Poutre BA continue — enveloppes et épures annotées",
      ],
      ["poteau-courbure", column, "Poteau BA — courbure nominale"],
      [
        "poteau-compression-simple",
        compressionSimple,
        "Poteau BA — compression simple, section circulaire",
      ],
      ["poteau-rigidite", stiffness, "Poteau BA — rigidité nominale"],
      ["poteau-compression-c", compressed, "Poteau BA — compression, pivot C"],
      [
        "poteau-flexion-composee-a",
        combined,
        "Poteau BA — flexion composée avec second ordre",
      ],
    ];
  });
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
  for (const [key, model, name] of models.filter(
    ([key]) => !only || only.split(",").includes(key),
  )) {
    const result = JSON.parse(
      execFileSync("python3", ["public/ec2-engine/bridge.py"], {
        input: JSON.stringify(model),
        encoding: "utf8",
        maxBuffer: 20 * 1024 * 1024,
      }),
    );
    const file = await page.evaluate(
      async ({ model, result, name }) => {
        const [
          { buildRCReport },
          { defaultReportSelection },
          { generateReportPdf },
          { generateReportTypst },
        ] = await Promise.all([
          import("/src/domain/rc/report.ts"),
          import("/src/domain/report.ts"),
          import("/src/lib/report-pdf.ts"),
          import("/src/lib/report-typst.ts"),
        ]);
        const type = model.kind === "rc-beam" ? "beam-size" : "column";
        const project = {
          id: "exemple",
          type,
          name,
          data: model,
          updatedAt: new Date().toISOString(),
        };
        const selection = defaultReportSelection(type, model);
        // Every complete BA note includes its actual LaTeX reinforcement plans.
        const report = buildRCReport(
          project,
          model,
          result,
          selection,
          "CaliSigma · exemple de vérification",
          new Date().toISOString(),
        );
        const pdf = await generateReportPdf(report),
          typst = await generateReportTypst(report);
        return { pdf: Array.from(pdf), typst, report, all_ok: result.all_ok };
      },
      { model, result, name },
    );
    writeFileSync(`${out}/${key}.pdf`, new Uint8Array(file.pdf));
    writeFileSync(`${out}/${key}.typ`, file.typst);
    mkdirSync("artifacts/detailed-reports", { recursive: true });
    writeFileSync(
      `artifacts/detailed-reports/${key}.json`,
      JSON.stringify(file.report, null, 2),
    );
    console.log(
      `${key}: ${file.pdf.length} PDF bytes, ${file.typst.length} Typst characters, controls=${file.all_ok}`,
    );
  }
  expect(errors).toEqual([]);
  await page.close();
  if (!process.argv.includes("--documents-only"))
    for (const phone of [false, true]) {
      const page = await browser.newPage({
        viewport: phone
          ? { width: 390, height: 844 }
          : { width: 1440, height: 1000 },
        isMobile: phone,
        hasTouch: phone,
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript((phone) => {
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
      }, phone);
      await page.goto(base);
      await seedTestArial(page);
      await page
        .getByRole("button", { name: "Passer la présentation" })
        .click();
      await page.goto(base + "/#/new/beam-size");
      await page
        .getByLabel("Nom du projet", { exact: true })
        .fill("Poutre BA · justification détaillée");
      await page
        .getByRole("button", { name: "Créer l’étude", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Explorer librement", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
        .click();
      let form = page.getByRole("dialog");
      await form
        .getByRole("button", { name: "Matériaux", exact: true })
        .click();
      await form
        .getByLabel("Coefficient de fluage φ", { exact: true })
        .scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${out}/els-parametres-${phone ? "mobile" : "desktop"}.png`,
        animations: "disabled",
      });
      await form.getByRole("button", { name: "Méthode", exact: true }).click();
      await form
        .getByRole("combobox", {
          name: "Liaison de la poutre aux appuis",
          exact: true,
        })
        .click();
      await page
        .getByRole("option", { name: "Poutre posée", exact: true })
        .click();
      await form
        .getByRole("button", { name: "Appliquer les paramètres", exact: true })
        .click();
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
      await page
        .getByRole("button", { name: "Ouvrir les résultats", exact: true })
        .click();
      await page
        .getByTestId("rc-results")
        .getByRole("button", { name: "ELS", exact: true })
        .click();
      await page
        .getByTestId("rc-results")
        .getByRole("heading", {
          name: "Flèche par intégration des courbures",
          exact: true,
        })
        .scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${out}/els-${phone ? "mobile" : "desktop"}.png`,
        animations: "disabled",
      });
      await page
        .getByRole("button", { name: "Revenir au schéma", exact: true })
        .click();
      await page
        .getByRole("button", {
          name: "Préparer la note de calcul",
          exact: true,
        })
        .click();
      await page.screenshot({
        path: `${out}/note-${phone ? "mobile" : "desktop"}.png`,
        animations: "disabled",
      });
      await page.getByRole("button", { name: "Annuler", exact: true }).click();
      await page
        .getByRole("button", { name: "Ouvrir les paramètres", exact: true })
        .click();
      form = page.getByRole("dialog");
      await form
        .getByRole("button", { name: "Note et plans", exact: true })
        .click();
      for (const [label, value] of [
        ["Repère de l’élément", "B1"],
        ["Niveau de l’élément", "R+2"],
        ["Bureau d’études / organisme", "BET — exemple CaliSigma"],
        ["Intitulé de l’affaire", "Résidence — exemple B1"],
        ["Référence de l’affaire", "EX-2026-042"],
        ["Dessiné par", "Ingénieur"],
        ["Vérifié par", "AB"],
        ["Indice du plan", "B"],
        ["Date du plan", "08/12/2026"],
      ])
        await form.getByLabel(label, { exact: true }).fill(value);
      await form
        .getByLabel("Bureau d’études / organisme", { exact: true })
        .scrollIntoViewIfNeeded();
      await form
        .getByLabel("Date du plan", { exact: true })
        .evaluate((node) => node.scrollIntoView({ block: "end" }));
      await page.screenshot({
        path: `${out}/cartouche-${phone ? "mobile" : "desktop"}.png`,
        animations: "disabled",
      });

      await page.close();
    }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
