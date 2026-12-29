// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { Provider } from "jotai";
import { createElement, type ReactNode } from "react";
import { makeAtomStore } from "../test-utils/renderWithAtoms";
import { progressionLoopEnabledAtom } from "@fretflow/fretboard/store/progressionAtoms";
import { isMutedAtom } from "@fretflow/fretboard/store/audioAtoms";
import { scaleVisibleAtom } from "@fretflow/fretboard/store/scaleAtoms";
import { shortcutsModalOpenAtom } from "../store/inspectorAtoms";
import { useKeyboardShortcuts } from "./useKeyboardShortcuts";

function makeWrapper(store: ReturnType<typeof makeAtomStore>) {
  return ({ children }: { children: ReactNode }) =>
    createElement(Provider, { store }, children);
}

describe("useKeyboardShortcuts", () => {
  it("toggles shortcuts modal on ?", () => {
    const store = makeAtomStore([[shortcutsModalOpenAtom, false]]);
    renderHook(() => useKeyboardShortcuts(), { wrapper: makeWrapper(store) });

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }));
    });
    expect(store.get(shortcutsModalOpenAtom)).toBe(true);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }));
    });
    expect(store.get(shortcutsModalOpenAtom)).toBe(false);
  });

  it("toggles loop on L and R", () => {
    const store = makeAtomStore([[progressionLoopEnabledAtom, false]]);
    renderHook(() => useKeyboardShortcuts(), { wrapper: makeWrapper(store) });

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "l" }));
    });
    expect(store.get(progressionLoopEnabledAtom)).toBe(true);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
    });
    expect(store.get(progressionLoopEnabledAtom)).toBe(false);
  });

  it("toggles mute on M and scale visibility on S", () => {
    const store = makeAtomStore([
      [isMutedAtom, false],
      [scaleVisibleAtom, true],
    ]);
    renderHook(() => useKeyboardShortcuts(), { wrapper: makeWrapper(store) });

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "m" }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "s" }));
    });
    expect(store.get(isMutedAtom)).toBe(true);
    expect(store.get(scaleVisibleAtom)).toBe(false);
  });

  it("ignores shortcuts when focus is inside an INPUT", () => {
    const store = makeAtomStore([[isMutedAtom, false]]);
    renderHook(() => useKeyboardShortcuts(), { wrapper: makeWrapper(store) });

    const input = document.createElement("input");
    document.body.appendChild(input);
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "m", bubbles: true }),
      );
    });
    expect(store.get(isMutedAtom)).toBe(false);
    input.remove();
  });

  it("ignores non-help shortcuts when a modal dialog is open", () => {
    const store = makeAtomStore([
      [isMutedAtom, false],
      [shortcutsModalOpenAtom, false],
    ]);
    renderHook(() => useKeyboardShortcuts(), { wrapper: makeWrapper(store) });

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    document.body.appendChild(dialog);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "m" }));
    });
    expect(store.get(isMutedAtom)).toBe(false);
    dialog.remove();
  });
});
