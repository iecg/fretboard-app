// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "jotai";
import {
  SAVED_PROGRESSIONS_STORAGE_KEY,
  deleteSavedProgressionAtom,
  loadSavedProgressionAtom,
  readSavedProgressions,
  reloadSavedProgressionsAtom,
  renameSavedProgressionAtom,
  saveCurrentProgressionAtom,
  savedProgressionsAtom,
  savedProgressionsErrorAtom,
} from "./savedProgressionsAtoms";
import { rootNoteAtom, scaleNameAtom } from "./scaleAtoms";
import {
  activeProgressionStepIndexAtom,
  progressionStepsAtom,
  progressionTempoBpmAtom,
} from "./progressionAtoms";

describe("savedProgressionsAtoms", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("supports save, rename, load, and delete round-trip", () => {
    const store = createStore();
    store.set(reloadSavedProgressionsAtom);
    store.set(rootNoteAtom, "G");
    store.set(scaleNameAtom, "dorian");
    store.set(progressionTempoBpmAtom, 112);
    store.set(progressionStepsAtom, [
      { id: "s1", degree: "i", duration: { value: 1, unit: "bar" }, qualityOverride: "m7", manualRoot: null },
      { id: "s2", degree: "IV", duration: { value: 1, unit: "bar" }, qualityOverride: "7", manualRoot: null },
    ]);

    const saved = store.set(saveCurrentProgressionAtom, "My Dorian Vamp");
    expect(saved).not.toBeNull();
    expect(store.get(savedProgressionsAtom)).toHaveLength(1);
    expect(store.get(savedProgressionsAtom)[0].name).toBe("My Dorian Vamp");
    expect(store.get(savedProgressionsErrorAtom)).toBeNull();

    // Rename
    store.set(renameSavedProgressionAtom, { id: saved!.id, name: "Renamed Vamp" });
    expect(store.get(savedProgressionsAtom)[0].name).toBe("Renamed Vamp");

    // Mutate live song state, then load saved progression back
    store.set(rootNoteAtom, "C");
    store.set(scaleNameAtom, "major");
    store.set(progressionTempoBpmAtom, 80);
    store.set(activeProgressionStepIndexAtom, 1);

    store.set(loadSavedProgressionAtom, saved!.id);
    expect(store.get(rootNoteAtom)).toBe("G");
    expect(store.get(scaleNameAtom)).toBe("dorian");
    expect(store.get(progressionTempoBpmAtom)).toBe(112);
    expect(store.get(activeProgressionStepIndexAtom)).toBe(0);
    expect(store.get(progressionStepsAtom)).toHaveLength(2);

    // Delete
    store.set(deleteSavedProgressionAtom, saved!.id);
    expect(store.get(savedProgressionsAtom)).toHaveLength(0);
  });

  it("handles corrupted JSON gracefully", () => {
    localStorage.setItem(SAVED_PROGRESSIONS_STORAGE_KEY, "{not valid json");
    expect(readSavedProgressions()).toEqual([]);

    const store = createStore();
    store.set(reloadSavedProgressionsAtom);
    expect(store.get(savedProgressionsAtom)).toEqual([]);
  });

  it("handles throwing localStorage.setItem (quota error) gracefully", () => {
    const store = createStore();
    store.set(reloadSavedProgressionsAtom);
    const initialSteps = store.get(progressionStepsAtom);

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError", "QuotaExceededError");
    });

    const result = store.set(saveCurrentProgressionAtom, "Too Big");
    expect(result).toBeNull();
    expect(store.get(savedProgressionsAtom)).toEqual([]);
    expect(store.get(savedProgressionsErrorAtom)).toMatch(/could not save/i);
    expect(store.get(progressionStepsAtom)).toEqual(initialSteps);
  });
});
