import { it, expect } from "vitest";
import { barDistribution } from "./distribution-plan";
import {
  calculatedSpacingCm,
  distributionSpacing,
} from "./reinforcement-spacing";

it("standard limits never relax the calculation or change the number of bars", () => {
  for (const length of [1.6, 4, 5.042, 12, 1000])
    for (const axis of [0.034, 0.056])
      for (const maximum of [0.05, 0.131, 1 / 6, 0.2, 0.25, 0.4]) {
        const n = barDistribution(length, axis, maximum),
          before = { ...n },
          s = distributionSpacing(n);
        expect(n).toEqual(before);
        if (s.maximum !== null) {
          expect(s.maximum + 1e-10).toBeGreaterThanOrEqual(n.pitch);
          expect(s.maximum).toBeLessThanOrEqual(maximum + 1e-10);
          expect(barDistribution(length, axis, s.maximum).count).toBe(n.count);
        } else expect(s.text).toMatch(/^e ≈ \d+(?:,\d)? cm$/);
      }
});
it("prefers a compatible usual limit and otherwise prints the actual pitch to one decimal", () => {
  expect(distributionSpacing(barDistribution(4, 0.034, 0.25)).text).toBe(
    "e ≤ 25 cm",
  );
  expect(distributionSpacing(barDistribution(12, 0.056, 1 / 6)).text).toBe(
    "e ≈ 16,5 cm",
  );
  expect(distributionSpacing(barDistribution(0.05, 0.056, 0.2)).text).toBe(
    "barre unique",
  );
  expect(calculatedSpacingCm(100 / 6)).toBe("≈ 16,7");
  expect(calculatedSpacingCm(25)).toBe("25");
});
