import { describe, expect, it } from "vitest";
import { formatPercent, percentRevealed } from "../progress";
import type { Neighborhood } from "../types";

const n = (id: string, area: number): Neighborhood => ({
  id,
  name: id,
  borough: "Brooklyn",
  kind: "residential",
  area,
});

const CITY: Neighborhood[] = [n("a", 1), n("b", 3), n("c", 6)];

describe("percentRevealed", () => {
  it("is 0 with nothing revealed and 1 with everything revealed", () => {
    expect(percentRevealed(CITY, new Set())).toBe(0);
    expect(percentRevealed(CITY, new Set(["a", "b", "c"]))).toBe(1);
  });

  it("weights by area, not by count", () => {
    // One of three neighborhoods, but 60% of the city.
    expect(percentRevealed(CITY, new Set(["c"]))).toBeCloseTo(0.6);
    // Two of three, but only 40%.
    expect(percentRevealed(CITY, new Set(["a", "b"]))).toBeCloseTo(0.4);
  });

  it("is monotonic: revealing more never lowers the percentage", () => {
    const revealed = new Set<string>();
    let previous = percentRevealed(CITY, revealed);
    for (const { id } of CITY) {
      revealed.add(id);
      const next = percentRevealed(CITY, revealed);
      expect(next).toBeGreaterThanOrEqual(previous);
      previous = next;
    }
  });

  it("is order-independent", () => {
    expect(percentRevealed(CITY, new Set(["a", "c"]))).toBe(
      percentRevealed(CITY, new Set(["c", "a"])),
    );
  });

  it("never exceeds 1 when a save holds ids the city no longer has", () => {
    // DCP republishes and renames codes; a stale localStorage save must not read as 140%.
    expect(percentRevealed(CITY, new Set(["a", "b", "c", "GONE1", "GONE2"]))).toBe(1);
  });

  it("returns 0 rather than dividing by zero on an empty city", () => {
    expect(percentRevealed([], new Set(["a"]))).toBe(0);
  });
});

describe("formatPercent", () => {
  it("keeps one decimal so early progress is visible rather than rounding to 0%", () => {
    expect(formatPercent(0)).toBe("0.0%");
    expect(formatPercent(0.004)).toBe("0.4%");
    expect(formatPercent(1)).toBe("100.0%");
  });
});
