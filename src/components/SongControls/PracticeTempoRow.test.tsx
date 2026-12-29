import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeAtomStore, renderWithStore } from "../../test-utils/renderWithAtoms";
import {
  countInEnabledAtom,
  DEFAULT_TEMPO_RAMP,
  tempoRampAtom,
  computeNextRampTempo,
} from "@fretflow/fretboard/store/audioAtoms";
import { PracticeTempoRow } from "./PracticeTempoRow";

describe("computeNextRampTempo", () => {
  it("returns null when disabled or not on an everyLoops boundary", () => {
    expect(computeNextRampTempo(100, 2, { ...DEFAULT_TEMPO_RAMP, enabled: false })).toBeNull();
    expect(computeNextRampTempo(100, 0, { ...DEFAULT_TEMPO_RAMP, enabled: true, everyLoops: 2 })).toBeNull();
    expect(computeNextRampTempo(100, 1, { ...DEFAULT_TEMPO_RAMP, enabled: true, everyLoops: 2 })).toBeNull();
  });

  it("increments by stepBpm every N loops and clamps at maxBpm", () => {
    const config = { enabled: true, stepBpm: 5, everyLoops: 2, maxBpm: 112 };
    expect(computeNextRampTempo(100, 2, config)).toBe(105);
    expect(computeNextRampTempo(105, 4, config)).toBe(110);
    expect(computeNextRampTempo(110, 6, config)).toBe(112);
    expect(computeNextRampTempo(112, 8, config)).toBeNull();
  });
});

describe("PracticeTempoRow", () => {
  it("toggles count-in and tempo ramp atoms", async () => {
    const user = userEvent.setup();
    const store = makeAtomStore([
      [countInEnabledAtom, false],
      [tempoRampAtom, DEFAULT_TEMPO_RAMP],
    ]);

    renderWithStore(<PracticeTempoRow />, store);

    const countInBtn = screen.getByTestId("count-in-toggle");
    const rampBtn = screen.getByTestId("tempo-ramp-toggle");

    expect(countInBtn).toHaveAttribute("aria-pressed", "false");
    expect(rampBtn).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("tempo-ramp-summary")).not.toBeInTheDocument();

    await user.click(countInBtn);
    expect(store.get(countInEnabledAtom)).toBe(true);
    expect(countInBtn).toHaveAttribute("aria-pressed", "true");

    await user.click(rampBtn);
    expect(store.get(tempoRampAtom).enabled).toBe(true);
    expect(rampBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("tempo-ramp-summary")).toHaveTextContent("+5 / 2 loops · max 180");
  });
});
