import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeAtomStore, renderWithStore } from "../../test-utils/renderWithAtoms";
import { reloadSavedProgressionsAtom } from "@fretflow/fretboard/store/savedProgressionsAtoms";
import { rootNoteAtom } from "@fretflow/fretboard/store/scaleAtoms";
import { SavedProgressionsPanel } from "./SavedProgressionsPanel";

describe("SavedProgressionsPanel", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves, renames, loads, and deletes a progression via UI controls", async () => {
    const user = userEvent.setup();
    const store = makeAtomStore([[rootNoteAtom, "D"]]);
    store.set(reloadSavedProgressionsAtom);

    renderWithStore(<SavedProgressionsPanel />, store);

    // Save current progression
    await user.click(screen.getByTestId("save-progression-open"));
    await user.type(screen.getByTestId("save-progression-input"), "Blues Idea");
    await user.click(screen.getByTestId("save-progression-confirm"));

    expect(screen.getByText("Blues Idea")).toBeInTheDocument();

    // Rename
    await user.click(screen.getByRole("button", { name: "Rename Blues Idea" }));
    const renameInput = screen.getByTestId("rename-progression-input");
    await user.clear(renameInput);
    await user.type(renameInput, "Slow Blues");
    await user.click(screen.getByRole("button", { name: "Confirm rename" }));

    expect(screen.getByText("Slow Blues")).toBeInTheDocument();

    // Change live root, then reload saved progression
    store.set(rootNoteAtom, "C");
    await user.click(screen.getByText("Slow Blues"));
    expect(store.get(rootNoteAtom)).toBe("D");

    // Delete
    await user.click(screen.getByRole("button", { name: "Delete Slow Blues" }));
    expect(screen.queryByText("Slow Blues")).not.toBeInTheDocument();
  });
});
