import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createStudy, parameters } from "./helpers";

test("G and Q remain on separate lines and inside their span on desktop and mobile", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer la présentation" }).click();
  await page.goto("/#/new/beam-size");
  await createStudy(page, "Poutre — annotations G / Q");
  const verify = async (count: number) => {
    const labels = page.getByTestId("rc-beam-load-labels");
    await expect(labels).toHaveCount(count);
    for (let i = 0; i < count; i++) {
      const g = (await labels
        .nth(i)
        .locator('[data-load-family="G"]')
        .boundingBox())!;
      const q = (await labels
        .nth(i)
        .locator('[data-load-family="Q"]')
        .boundingBox())!;
      const span = (await page
        .locator(`[data-element="span:${i}"] [data-selection-bounds]`)
        .boundingBox())!;
      expect(g.y + g.height).toBeLessThan(q.y - 1);
      for (const box of [g, q]) {
        expect(box.x).toBeGreaterThanOrEqual(span.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(span.x + span.width + 1);
      }
    }
  };
  await verify(1);
  await parameters(page);
  let form = page.getByRole("dialog");
  await form
    .getByRole("button", { name: "Ajouter une travée", exact: true })
    .click();
  await form
    .getByRole("button", { name: "Ajouter une travée", exact: true })
    .click();
  await form.getByLabel("Portée nue L2", { exact: true }).fill("0,5");
  await form
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await verify(3);
  await parameters(page);
  form = page.getByRole("dialog");
  await form.getByLabel("Portée nue L2", { exact: true }).fill("2");
  await form
    .getByRole("button", { name: "Appliquer les paramètres", exact: true })
    .click();
  await verify(3);
  mkdirSync("artifacts/report-diagram-revision", { recursive: true });
  await page.screenshot({
    path: `artifacts/report-diagram-revision/loads-${info.project.name}.png`,
    animations: "disabled",
  });
});
