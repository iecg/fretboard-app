import { atom } from "jotai";
import type { ProgressionStep } from "../progressions/progressionDomain";
import { rootNoteAtom, scaleNameAtom } from "./scaleAtoms";
import {
  activeProgressionStepIndexAtom,
  loadedPresetIdAtom,
  progressionStepsAtom,
  progressionTempoBpmAtom,
} from "./progressionAtoms";

export const SAVED_PROGRESSIONS_STORAGE_KEY = "fretflow:saved-progressions:v1";

export interface SavedProgression {
  id: string;
  name: string;
  rootNote: string;
  scaleName: string;
  bpm: number;
  steps: ProgressionStep[];
  updatedAt: number;
}

function isValidSavedProgression(value: unknown): value is SavedProgression {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.rootNote === "string" &&
    typeof v.scaleName === "string" &&
    typeof v.bpm === "number" &&
    Number.isFinite(v.bpm) &&
    Array.isArray(v.steps) &&
    typeof v.updatedAt === "number"
  );
}

export function readSavedProgressions(): SavedProgression[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(SAVED_PROGRESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSavedProgression);
  } catch {
    return [];
  }
}

function writeSavedProgressions(
  list: SavedProgression[],
): { ok: true } | { ok: false; error: string } {
  try {
    if (typeof localStorage === "undefined") {
      return { ok: false, error: "Local storage is unavailable." };
    }
    localStorage.setItem(SAVED_PROGRESSIONS_STORAGE_KEY, JSON.stringify(list));
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save progression (storage full or blocked)." };
  }
}

function generateId(): string {
  return `sp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const savedProgressionsStorageAtom = atom<SavedProgression[]>(readSavedProgressions());

export const savedProgressionsAtom = atom<SavedProgression[]>((get) =>
  get(savedProgressionsStorageAtom),
);

export const savedProgressionsErrorAtom = atom<string | null>(null);

export const reloadSavedProgressionsAtom = atom(null, (_get, set) => {
  set(savedProgressionsStorageAtom, readSavedProgressions());
  set(savedProgressionsErrorAtom, null);
});

export const saveCurrentProgressionAtom = atom(
  null,
  (get, set, rawName: string): SavedProgression | null => {
    const name = rawName.trim();
    if (!name) return null;
    const entry: SavedProgression = {
      id: generateId(),
      name,
      rootNote: get(rootNoteAtom),
      scaleName: get(scaleNameAtom),
      bpm: get(progressionTempoBpmAtom),
      steps: get(progressionStepsAtom).map((step) => ({
        ...step,
        duration: { ...step.duration },
      })),
      updatedAt: Date.now(),
    };
    const next = [entry, ...get(savedProgressionsStorageAtom)];
    const result = writeSavedProgressions(next);
    if (!result.ok) {
      set(savedProgressionsErrorAtom, result.error);
      return null;
    }
    set(savedProgressionsErrorAtom, null);
    set(savedProgressionsStorageAtom, next);
    return entry;
  },
);

export const renameSavedProgressionAtom = atom(
  null,
  (get, set, update: { id: string; name: string }) => {
    const name = update.name.trim();
    if (!name) return;
    const next = get(savedProgressionsStorageAtom).map((item) =>
      item.id === update.id ? { ...item, name, updatedAt: Date.now() } : item,
    );
    const result = writeSavedProgressions(next);
    if (!result.ok) {
      set(savedProgressionsErrorAtom, result.error);
      return;
    }
    set(savedProgressionsErrorAtom, null);
    set(savedProgressionsStorageAtom, next);
  },
);

export const deleteSavedProgressionAtom = atom(null, (get, set, id: string) => {
  const next = get(savedProgressionsStorageAtom).filter((item) => item.id !== id);
  const result = writeSavedProgressions(next);
  if (!result.ok) {
    set(savedProgressionsErrorAtom, result.error);
    return;
  }
  set(savedProgressionsErrorAtom, null);
  set(savedProgressionsStorageAtom, next);
});

export const loadSavedProgressionAtom = atom(null, (get, set, id: string) => {
  const entry = get(savedProgressionsStorageAtom).find((item) => item.id === id);
  if (!entry) return;
  set(loadedPresetIdAtom, null);
  set(rootNoteAtom, entry.rootNote);
  set(scaleNameAtom, entry.scaleName);
  set(progressionTempoBpmAtom, entry.bpm);
  set(
    progressionStepsAtom,
    entry.steps.map((step) => ({ ...step, duration: { ...step.duration } })),
  );
  set(activeProgressionStepIndexAtom, 0);
});
