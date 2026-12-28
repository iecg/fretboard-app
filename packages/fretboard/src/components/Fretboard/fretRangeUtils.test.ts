import { describe, expect, it } from "vitest";
import { computeVisibleFretRange } from "./fretRangeUtils";

describe("computeVisibleFretRange", () => {
  const base = {
    startFret: 0,
    endFret: 13,
    maxFret: 12,
    neckWidth: 1040,
    stringRowPx: 44,
  };

  it("returns frets starting at 0 when scrolled to the left edge", () => {
    const result = computeVisibleFretRange({
      ...base,
      scrollLeft: 0,
      clientWidth: 360,
    });
    expect(result.firstFret).toBe(0);
    expect(result.lastFret).toBeGreaterThanOrEqual(2);
    expect(result.lastFret).toBeLessThan(12);
    expect(result.canScrollLeft).toBe(false);
    expect(result.canScrollRight).toBe(true);
  });

  it("reports both scroll edges available in the middle of the neck", () => {
    const result = computeVisibleFretRange({
      ...base,
      scrollLeft: 320,
      clientWidth: 360,
    });
    expect(result.firstFret).toBeGreaterThan(0);
    expect(result.lastFret).toBeLessThan(12);
    expect(result.firstFret).toBeLessThanOrEqual(result.lastFret);
    expect(result.canScrollLeft).toBe(true);
    expect(result.canScrollRight).toBe(true);
  });

  it("reports canScrollRight=false when scrolled to the far right edge", () => {
    const result = computeVisibleFretRange({
      ...base,
      scrollLeft: base.neckWidth - 360,
      clientWidth: 360,
    });
    expect(result.lastFret).toBe(12);
    expect(result.canScrollLeft).toBe(true);
    expect(result.canScrollRight).toBe(false);
  });

  it("handles zero clientWidth gracefully without NaN", () => {
    const result = computeVisibleFretRange({
      ...base,
      scrollLeft: 0,
      clientWidth: 0,
    });
    expect(result.firstFret).toBe(0);
    expect(result.lastFret).toBe(0);
    expect(result.canScrollLeft).toBe(false);
    expect(result.canScrollRight).toBe(false);
  });
});
