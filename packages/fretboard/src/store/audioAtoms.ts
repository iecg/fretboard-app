import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import { k, booleanStorage, GET_ON_INIT, createStorage, enumValidator } from "../utils/storage";
import type { QualitySetting } from "../progressions/audio/sound/qualityTiers";

export const audioErrorAtom = atom<string | null>(null);

/**
 * Set when Safari's Web Audio output session is detected as wedged (context
 * reports "running" + currentTime advances, but the hardware clock is frozen —
 * see `core/audioOutputHealth.ts`). Not persisted: a browser restart clears the
 * condition, and so does a reload of this flag. Drives a guidance banner.
 */
export const audioOutputWedgedAtom = atom<boolean>(false);

/** Session-scoped dismissal for the mobile silent/blocked audio hint banner. */
export const audioWarningDismissedAtom = atom<boolean>(false);

export interface TempoRampConfig {
  enabled: boolean;
  stepBpm: number;
  everyLoops: number;
  maxBpm: number;
}

export const DEFAULT_TEMPO_RAMP: TempoRampConfig = {
  enabled: false,
  stepBpm: 5,
  everyLoops: 2,
  maxBpm: 180,
};

/** Play a 1-bar metronome count-in before progression playback starts. */
export const countInEnabledAtom = atom<boolean>(false);

/** Speed-trainer configuration: optionally ramp tempo up every N completed loops. */
export const tempoRampAtom = atom<TempoRampConfig>(DEFAULT_TEMPO_RAMP);

/**
 * Returns the next ramped tempo BPM after `completedLoops`, or `null` when no
 * ramp increment should occur.
 */
export function computeNextRampTempo(
  currentBpm: number,
  completedLoops: number,
  config: TempoRampConfig,
): number | null {
  if (!config.enabled || config.everyLoops <= 0 || config.stepBpm <= 0) return null;
  if (completedLoops <= 0 || completedLoops % config.everyLoops !== 0) return null;
  const next = Math.min(config.maxBpm, currentBpm + config.stepBpm);
  return next > currentBpm ? next : null;
}

export const enharmonicDisplayAtom = atom<"auto" | "on" | "off">("auto");

export const isMutedAtom = atomWithStorage(
  k("isMuted"),
  false,
  booleanStorage,
  GET_ON_INIT,
);

export const toggleMuteAtom = atom(null, (get, set) => {
  set(isMutedAtom, !get(isMutedAtom));
});

const QUALITY_VALUES = ["auto", "eco", "standard", "high"] as const satisfies readonly QualitySetting[];

export const audioQualityAtom = atomWithStorage<QualitySetting>(
  k("audioQuality"),
  "auto",
  createStorage<QualitySetting>({
    serialize: (v) => v,
    deserialize: (v) => v as QualitySetting,
    validate: enumValidator(QUALITY_VALUES),
  }),
  GET_ON_INIT,
);
