import { parse } from "opentype.js";
import { isTauri, invoke } from "@tauri-apps/api/core";
export const ARIAL_DB = "calisigma.pdf-fonts.v1";
export const ARIAL_STORE = "faces";
export const arialStyles = [
  "normal",
  "bold",
  "italics",
  "bolditalics",
] as const;
export type ArialStyle = (typeof arialStyles)[number];
export class ArialUnavailable extends Error {
  constructor() {
    super(
      "Arial n’est pas disponible sur cet appareil. Importez les quatre fichiers de la famille Arial pour créer le PDF.",
    );
    this.name = "ArialUnavailable";
  }
}
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const q = indexedDB.open(ARIAL_DB, 1);
    q.onupgradeneeded = () => q.result.createObjectStore(ARIAL_STORE);
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
  });
}
export function base64(bytes: Uint8Array) {
  let value = "";
  for (let i = 0; i < bytes.length; i += 8192)
    value += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(value);
}
function decode(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
async function stored() {
  const db = await database();
  try {
    return await Promise.all(
      arialStyles.map(
        (style) =>
          new Promise<Uint8Array | undefined>((resolve, reject) => {
            const q = db
              .transaction(ARIAL_STORE)
              .objectStore(ARIAL_STORE)
              .get(style);
            q.onsuccess = () =>
              resolve(
                typeof q.result === "string" ? decode(q.result) : undefined,
              );
            q.onerror = () => reject(q.error);
          }),
      ),
    );
  } finally {
    db.close();
  }
}
export type ArialFace = { bytes: Uint8Array; font: ReturnType<typeof parse> };
let cache: Promise<Record<ArialStyle, ArialFace>> | undefined;
export async function arialFonts() {
  return (cache ??= (async () => {
    let bytes = await stored().catch(() => [] as (Uint8Array | undefined)[]);
    if (bytes.some((v) => !v) || bytes.length !== 4) {
      if (!isTauri()) throw new ArialUnavailable();
      bytes = await Promise.all(
        arialStyles.map(async (style) => {
          try {
            return new Uint8Array(
              await invoke<ArrayBuffer>("read_pdf_arial_font", { style }),
            );
          } catch {
            return undefined;
          }
        }),
      );
    }
    if (bytes.length !== 4 || bytes.some((v) => !v?.byteLength))
      throw new ArialUnavailable();
    const entries = arialStyles.map((style, i) => {
      const b = bytes[i]!;
      const font = parse(b.slice().buffer);
      if (!/^Arial(?:MT)?$/i.test(font.names.fontFamily?.en ?? ""))
        throw Error("Le fichier choisi n’appartient pas à la famille Arial.");
      return [style, { bytes: b, font }];
    });
    return Object.fromEntries(entries) as Record<ArialStyle, ArialFace>;
  })().catch((e) => {
    cache = undefined;
    throw e;
  }));
}
export async function importArial(files: FileList | File[]) {
  const faces = new Map<ArialStyle, Uint8Array>();
  for (const file of Array.from(files)) {
    if (file.size > 8 * 1024 * 1024)
      throw Error("Un fichier de police ne doit pas dépasser 8 Mo.");
    const bytes = new Uint8Array(await file.arrayBuffer()),
      font = parse(bytes.slice().buffer);
    if (!/^Arial(?:MT)?$/i.test(font.names.fontFamily?.en ?? ""))
      throw Error(`${file.name} n’est pas une police Arial.`);
    const name = font.names.fontSubfamily?.en ?? "",
      bold = /bold|gras/i.test(name),
      italic = /italic|oblique|italique/i.test(name);
    const style = bold
      ? italic
        ? "bolditalics"
        : "bold"
      : italic
        ? "italics"
        : "normal";
    if (faces.has(style))
      throw Error("Plusieurs fichiers correspondent au même style Arial.");
    faces.set(style, bytes);
  }
  if (faces.size !== 4)
    throw Error(
      "Sélectionnez Arial normal, gras, italique et gras italique ensemble.",
    );
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ARIAL_STORE, "readwrite");
      for (const [style, bytes] of faces)
        tx.objectStore(ARIAL_STORE).put(base64(bytes), style);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
  cache = undefined;
  await arialFonts();
}
