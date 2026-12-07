import { chromium, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const directory = "docs/header-icons-preview";
mkdirSync(directory, { recursive: true });
mkdirSync("artifacts/header-icons", { recursive: true });
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Icônes métier — CaliSigma Structural</title><style>
@font-face{font-family:DM;src:url('/fonts/DMSans-Variable.ttf')}*{box-sizing:border-box}body{margin:0;background:#111316;color:#e9edf4;font-family:DM,sans-serif;padding:36px 40px}h1{font-size:27px;font-weight:550;margin:0 0 8px}header p{color:#a4acb9;font-size:15px;margin:0 0 20px;max-width:1000px}h2{font-size:15px;font-weight:550;margin:22px 0 10px;color:#b8c2d2}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.item{display:flex;gap:14px;align-items:center;min-height:105px;padding:16px 12px;border:1px solid #2b303a;border-radius:8px;background:#191b20}.icons{display:grid;grid-template-columns:24px 12px 24px;align-items:center;gap:5px;flex:none}.old{color:#929baa}.new{color:#e9edf4}.arrow{color:#697181;font-size:13px}.item svg{display:block;width:24px;height:24px}.copy{min-width:0}.copy strong{display:block;font-size:14px;font-weight:550;margin-bottom:5px}.copy p{color:#a4acb9;font-size:12px;line-height:17px;margin:0}.foot{margin:22px 0 0;color:#929baa;font-size:12px;line-height:19px}.actual{display:flex;align-items:center;gap:10px;margin-top:18px;font-size:12px;color:#a4acb9}.actual svg{width:18px;height:18px}
</style></head><body><div id="root"></div><script type="module">
import React from '/node_modules/.vite/deps/react.js';import ReactDOM from'/node_modules/.vite/deps/react-dom_client.js';import*as Lucide from'/node_modules/.vite/deps/lucide-react.js';import{ProjectToolIcon,projectToolDefinitions as d}from'/src/components/project-tool-icon.tsx';
const e=React.createElement,old={materials:'Layers',loads:'ArrowDown',reinforcement:'Component',method:'SlidersHorizontal',catalogue:'BookOpen',results:'FileChartColumn',report:'FileDown',plan:'DraftingCompass',saved:'Check','add-span':'Plus','floor-add':'Plus','floor-copy':'Copy','floor-up':'ArrowUp','floor-down':'ArrowDown',grid:'Grid2X2',roof:'House',connections:'ListChecks',support:'Waypoints','distributed-load':'ArrowDownWideNarrow',moment:'RotateCw',member:'Minus',column:'Columns3',hinge:'CircleDot','beam-section':'RectangleHorizontal','span-x':'Grid2X2','span-y':'Square'};
const oldIcon=name=>name==='rotation'?e('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8},e('path',{d:'M3 19H21M3 16C8 2 16 22 21 6'})):e(Lucide[old[name]],{size:24,strokeWidth:1.8});
const groups=[['Paramètres et documents',['materials','loads','reinforcement','method','catalogue','results','report','plan','saved']],['Bâtiment et niveaux',['floor-add','floor-copy','floor-up','floor-down','grid','roof','connections','span-x','span-y']],['Éléments et diagrammes',['support','distributed-load','moment','member','column','hinge','beam-section','add-span','rotation']]];
ReactDOM.createRoot(document.getElementById('root')).render(e(React.Fragment,null,e('header',null,e('h1',null,'CaliSigma Structural · icônes des projets'),e('p',null,'À gauche : ancien symbole. À droite : dessin métier. Les boutons conservent leur nom, leur destination et leur raccourci.')),...groups.map(([title,names])=>e('section',{key:title},e('h2',null,title),e('div',{className:'grid'},...names.map(name=>e('article',{className:'item',key:name},e('div',{className:'icons'},e('span',{className:'old'},oldIcon(name)),e('span',{className:'arrow'},'→'),e('span',{className:'new'},e(ProjectToolIcon,{name}))),e('div',{className:'copy'},e('strong',null,d[name].label),e('p',null,d[name].purpose))))))),e('div',{className:'actual'},'Taille réelle dans les en-têtes :',...['materials','reinforcement','loads','roof','connections','results','report','plan'].map(name=>e(ProjectToolIcon,{name,key:name}))),e('p',{className:'foot'},'Conservés : paramètres, calcul, vue, édition, annuler/rétablir, aide, clavier et corbeille. Les icônes des projets types, 2D/3D et les repères rouges « max » restent identiques.')));
</script></body></html>`;
writeFileSync("artifacts/header-icons/atlas.html", html);
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.CALISIGMA_PREVIEW_URL || "http://127.0.0.1:1420";
try {
  const atlas = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  const errors = [];
  atlas.on("pageerror", (e) => errors.push(e.message));
  await atlas.goto(base + "/artifacts/header-icons/atlas.html");
  await expect(atlas.locator(".item")).toHaveCount(27);
  await atlas.evaluate(() => document.fonts.ready);
  await atlas.screenshot({
    path: directory + "/icon-gallery.png",
    fullPage: true,
    animations: "disabled",
  });
  expect(errors).toEqual([]);
  await atlas.close();
  const inventory = [];
  for (const mobile of [false, true]) {
    const mode = mobile ? "mobile" : "desktop";
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1000 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    await page.addInitScript((phone) => {
      Object.assign(window, {
        isTauri: true,
        __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => {} },
        __TAURI_INTERNALS__: {
          transformCallback: () => 1,
          unregisterCallback: () => {},
          invoke: async (command, args) => {
            if (command === "desktop_menu_ready") return false;
            if (command === "plugin:event|listen") return 1;
            if (command === "read_workspace")
              return JSON.parse(
                localStorage.getItem("structcalc.workspace.v1") ?? "null",
              );
            if (command === "write_workspace")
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
    }, mobile);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    await page.getByRole("button", { name: "Passer la présentation" }).click();
    for (const type of [
      "beam",
      "frame",
      "column-load",
      "wall-load",
      "building",
      "column",
      "beam-size",
      "wall",
      "stairs",
      "ground-slab",
      "slab",
      "retaining",
      "footing",
    ]) {
      await page.goto(base + "/#/new/" + type);
      await page
        .getByLabel("Nom du projet", { exact: true })
        .fill("Étude " + type);
      await page
        .getByRole("button", { name: "Créer l’étude", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Explorer librement", exact: true })
        .click();
      const header = page.locator(".project-header");
      await expect(header).toBeVisible();
      await expect(page.locator(".guide-coach")).toHaveCount(0);
      inventory.push({
        type,
        mode,
        buttons: await header.locator("button").evaluateAll((buttons) =>
          buttons.map((b) => ({
            label:
              b.getAttribute("aria-label") ??
              b.getAttribute("title") ??
              b.textContent.trim(),
            group: b.closest("[role=group]")?.getAttribute("aria-label"),
            icon:
              b.querySelector("svg")?.getAttribute("data-project-tool-icon") ??
              b.querySelector("svg")?.getAttribute("class"),
          })),
        ),
      });
      if (["beam", "building", "beam-size", "column-load"].includes(type)) {
        // Show the changed business controls rather than the trailing Save
        // group. A second capture below documents the project actions.
        if (mobile && type === "building")
          await header
            .getByRole("button", {
              name: "Configurer la toiture",
              exact: true,
            })
            .scrollIntoViewIfNeeded();
        await header.screenshot({
          path: directory + "/" + type + "-" + mode + "-header.png",
          animations: "disabled",
        });
        if (["building", "beam-size"].includes(type)) {
          await page.screenshot({
            path: directory + "/" + type + "-" + mode + ".png",
            animations: "disabled",
          });
          if (mobile) {
            await header
              .getByRole("button", {
                name: "Préparer la note de calcul",
                exact: true,
              })
              .scrollIntoViewIfNeeded();
            await header.screenshot({
              path: directory + "/" + type + "-mobile-project-actions.png",
              animations: "disabled",
            });
          }
        }
      }
    }
    await page.close();
  }
  writeFileSync(
    directory + "/inventory.json",
    JSON.stringify(inventory, null, 2),
  );
  expect(errors).toEqual([]);
  console.log(
    "Captured 27 icon comparisons and 13 project headers on desktop/mobile.",
  );
} finally {
  await browser.close();
}
