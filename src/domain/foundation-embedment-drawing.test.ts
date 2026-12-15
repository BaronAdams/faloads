import { expect, it } from "vitest";
import { foundationSoilSvg } from "./foundation-drawing";
import { foundationDefaults } from "./foundation";
import type { SoilLayer } from "./foundation-soil";

const layers: SoilLayer[] = [
  {
    name: "Remblai",
    thickness: 0.55,
    weight: 18,
    testRef: "",
    pressure: 0,
    modulus: 0,
    cone: 0,
  },
  {
    name: "Limon",
    thickness: 1.8,
    weight: 19,
    testRef: "",
    pressure: 0,
    modulus: 0,
    cone: 0,
  },
  {
    name: "Sable",
    thickness: 4.15,
    weight: 20,
    testRef: "",
    pressure: 0,
    modulus: 0,
    cone: 0,
  },
];
const footing = { ...foundationDefaults(), B: 2.7, b: 0.4, h: 0.46 };

it("représente le pied de la semelle à D, à la même échelle verticale que le sol rapproché", () => {
  const svg = foundationSoilSvg(layers, 1.15, footing);
  const slab = svg.match(/<rect id="soil-footing"[^>]+>/)![0];
  const value = (tag: string, name: string) =>
    Number(tag.match(new RegExp(`\\b${name}="([^"]+)"`))![1]);
  const soil = [...svg.matchAll(/<rect x="34"[^>]+>/g)].map((m) => m[0]);
  const level = svg.match(/<line id="soil-base-level"[^>]+>/)![0];
  const base = value(slab, "y") + value(slab, "height");
  expect(base).toBeCloseTo(value(level, "y1"), 10);
  expect(base).toBeGreaterThan(value(soil[1], "y"));
  expect(base).toBeLessThan(value(soil[1], "y") + value(soil[1], "height"));
  expect(value(slab, "height") / value(soil[0], "height")).toBeCloseTo(
    0.46 / 0.55,
    10,
  );
  expect(svg).toContain("Couche d’assise : 2 · Limon");
  expect(svg).toContain("Profil complet du terrain");
});

it("désigne la couche sous une interface et ne prolonge pas un sondage absent sous la base", () => {
  expect(foundationSoilSvg(layers, 0.55, footing)).toContain(
    "Couche d’assise : 2 · Limon",
  );
  for (const D of [6.5, 8])
    expect(foundationSoilSvg(layers, D, footing)).toContain(
      "Couche d’assise non identifiée",
    );
  expect(foundationSoilSvg([], 1, footing)).toBe("");
});
