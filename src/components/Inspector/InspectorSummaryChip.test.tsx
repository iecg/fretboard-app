import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeAtomStore, renderWithStore } from "../../test-utils/renderWithAtoms";
import { rootNoteAtom, scaleNameAtom } from "@fretflow/fretboard/store/scaleAtoms";
import { fingeringPatternAtom } from "@fretflow/fretboard/store/fingeringAtoms";
import { practiceLensAtom } from "@fretflow/fretboard/store/practiceLensAtoms";
import { InspectorSummaryChip } from "./InspectorSummaryChip";

describe("InspectorSummaryChip", () => {
  it("renders key/scale, pattern, lens, and chord segments and switches tabs on click", async () => {
    const user = userEvent.setup();
    const onSelectTab = vi.fn();
    const store = makeAtomStore([
      [rootNoteAtom, "G"],
      [scaleNameAtom, "major"],
      [fingeringPatternAtom, "3nps"],
      [practiceLensAtom, "guide"],
    ]);

    renderWithStore(
      <InspectorSummaryChip activeTab="view" onSelectTab={onSelectTab} />,
      store,
    );

    const keySeg = screen.getByTestId("inspector-summary-key");
    const patternSeg = screen.getByTestId("inspector-summary-pattern");
    const lensSeg = screen.getByTestId("inspector-summary-lens");
    const chordSeg = screen.getByTestId("inspector-summary-chord");

    expect(keySeg).toHaveTextContent(/G Major/i);
    expect(patternSeg).toHaveTextContent("3NPS");
    expect(lensSeg).toHaveTextContent(/guide/i);
    expect(chordSeg).toBeInTheDocument();

    await user.click(keySeg);
    expect(onSelectTab).toHaveBeenCalledWith("song");

    await user.click(patternSeg);
    expect(onSelectTab).toHaveBeenCalledWith("view");

    await user.click(lensSeg);
    expect(onSelectTab).toHaveBeenCalledWith("view");

    await user.click(chordSeg);
    expect(onSelectTab).toHaveBeenCalledWith("song");
  });
});
