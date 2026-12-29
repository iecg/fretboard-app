import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeAtomStore, renderWithStore } from "../../test-utils/renderWithAtoms";
import { focusModeAtom } from "../../store/inspectorAtoms";
import { FocusModeButton } from "./FocusModeButton";

describe("FocusModeButton", () => {
  it("renders unpressed by default and toggles focusModeAtom on click", async () => {
    const store = makeAtomStore([[focusModeAtom, false]]);
    renderWithStore(<FocusModeButton />, store);

    const button = screen.getByTestId("focus-mode-toggle");
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAccessibleName(/enter focus mode/i);

    await userEvent.click(button);
    expect(store.get(focusModeAtom)).toBe(true);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAccessibleName(/exit focus mode/i);

    await userEvent.click(button);
    expect(store.get(focusModeAtom)).toBe(false);
    expect(button).toHaveAttribute("aria-pressed", "false");
  });
});
