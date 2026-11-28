/** Private test fixtures only. Never copied into public/, dist/ or native bundles. */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
export const fontDir = resolve(".cache/test-arial");
export const fontFiles = {
  normal: "Arial.TTF",
  bold: "Arialbd.TTF",
  italics: "Ariali.TTF",
  bolditalics: "Arialbi.TTF",
};
export function testArialFiles() {
  const files = Object.values(fontFiles).map((file) => join(fontDir, file));
  if (!files.every(existsSync))
    throw Error(
      "Missing private Arial test fonts. Run node tools/test-arial.mjs --download, or set ARIAL_FONT_DIR and run node tools/test-arial.mjs.",
    );
  return files;
}
export async function seedTestArial(page) {
  testArialFiles();
  const data = Object.entries(fontFiles).map(([key, file]) => [
    key,
    readFileSync(join(fontDir, file)).toString("base64"),
  ]);
  await page.evaluate(async (faces) => {
    const db = await new Promise((resolve, reject) => {
      const q = indexedDB.open("calisigma.pdf-fonts.v1", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("faces");
      q.onsuccess = () => resolve(q.result);
      q.onerror = () => reject(q.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("faces", "readwrite");
      for (const [key, value] of faces) tx.objectStore("faces").put(value, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, data);
}
async function prepare() {
  mkdirSync(fontDir, { recursive: true });
  if (process.env.ARIAL_FONT_DIR) {
    const source = process.env.ARIAL_FONT_DIR;
    for (const file of Object.values(fontFiles)) {
      const options = [file, file.toLowerCase()].map((name) =>
        join(source, name),
      );
      const path = options.find(existsSync);
      if (!path) throw Error(`Missing ${file} in ARIAL_FONT_DIR`);
      copyFileSync(path, join(fontDir, file));
    }
  } else if (process.argv.includes("--download")) {
    // Original Microsoft package kept intact in this ignored, non-distributed test cache.
    const archive = join(fontDir, "arial32.exe");
    execFileSync(
      "curl",
      [
        "--fail",
        "--location",
        "--retry",
        "2",
        "--max-time",
        "90",
        "--output",
        archive,
        "https://downloads.sourceforge.net/corefonts/arial32.exe",
      ],
      { stdio: "inherit" },
    );
    const bytes = readFileSync(archive);
    if (
      createHash("sha256").update(bytes).digest("hex") !==
      "85297a4d146e9c87ac6f74822734bdee5f4b2a722d7eaa584b7f2cbf76f478f6"
    )
      throw Error("Arial test package checksum mismatch");
    execFileSync("python3", ["tools/extract-test-arial.py", archive, fontDir], {
      stdio: "inherit",
    });
  }
  testArialFiles();
  console.log(
    "Private Arial test fixtures ready; not included in application bundles.",
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await prepare();
