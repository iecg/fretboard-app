import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { InspectorTabId } from "../components/Inspector/tabs";

export const inspectorActiveTabAtom = atom<InspectorTabId>("view");
export const showBoardLegendAtom = atomWithStorage<boolean>(
  "fretflow:show-board-legend",
  false,
);
export const focusModeAtom = atom<boolean>(false);
export const shortcutsModalOpenAtom = atom<boolean>(false);
