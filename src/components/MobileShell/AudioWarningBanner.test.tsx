// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { audioErrorAtom, audioOutputWedgedAtom } from "@fretflow/fretboard/store/audioAtoms";
import { makeAtomStore, renderWithStore } from "../../test-utils/renderWithAtoms";
import { AudioWarningBanner } from "./AudioWarningBanner";

describe("AudioWarningBanner", () => {
  it("renders nothing when audio has no error or wedged state", () => {
    const store = makeAtomStore([
      [audioErrorAtom, null],
      [audioOutputWedgedAtom, false],
    ]);
    renderWithStore(<AudioWarningBanner />, store);
    expect(screen.queryByTestId("audio-warning-banner")).not.toBeInTheDocument();
  });

  it("shows guidance when audioErrorAtom is set and hides on dismiss", async () => {
    const user = userEvent.setup();
    const store = makeAtomStore([
      [audioErrorAtom, "blocked"],
      [audioOutputWedgedAtom, false],
    ]);
    renderWithStore(<AudioWarningBanner />, store);
    expect(screen.getByTestId("audio-warning-banner")).toBeInTheDocument();
    expect(screen.getByText(/silent mode/i)).toBeInTheDocument();

    await user.click(screen.getByTestId("audio-warning-dismiss"));
    expect(screen.queryByTestId("audio-warning-banner")).not.toBeInTheDocument();
  });

  it("shows guidance when audioOutputWedgedAtom is true and has no axe violations", async () => {
    const store = makeAtomStore([
      [audioErrorAtom, null],
      [audioOutputWedgedAtom, true],
    ]);
    const { container } = renderWithStore(<AudioWarningBanner />, store);
    expect(screen.getByTestId("audio-warning-banner")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
