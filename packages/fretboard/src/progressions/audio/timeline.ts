/**
 * Shared progression timeline anchored to `AudioContext.currentTime`.
 *
 * Every progression UI surface (playhead, position readout, active-step
 * badge) reads its position from this module. The audio scheduler is the
 * sole writer: it calls `setActiveStep` whenever it schedules a chord, so
 * the visual layer never derives its motion from a JS timer that can drift
 * from the audio clock.
 *
 * Two consequences flow from "AudioContext is the master clock":
 *  1. The metronome's audible click and the playhead's pixel position
 *     reference the same currentTime, so they stay locked over arbitrary
 *     durations.
 *  2. Chord transitions advance React state when the audio clock crosses
 *     the boundary rather than when a `setTimeout` fires, eliminating the
 *     50–100ms perceived lag at every chord change.
 *
 * The module keeps a tiny piece of state — no listeners array is needed
 * because consumers poll on a short interval; pull-based fits the React
 * mental model better than push-based for animation.
 */

let getAudioTime: (() => number) | null = null;

/**
 * Register the active AudioContext clock reader (called by `bus.ts` when the
 * progression AudioContext is created or torn down). Decoupling this avoids a
 * static import from the UI timeline into the Tone.js audio runtime chunk.
 */
export function registerTimelineClock(reader: (() => number) | null): void {
  getAudioTime = reader;
}

interface ActiveStep {
  /** The step index in `progressionStepsAtom` order. */
  stepIndex: number;
  /** AudioContext time at which this step started playing. */
  audioStartTime: number;
  /** Step length in seconds. */
  durationSec: number; // local duration
  /** Offset from the beginning of the progression to the start of this step. */
  cumulativeStartSec: number; // cumulative offset
  /** Total duration of the progression in seconds. */
  totalDurationSec: number; // total progression length
}

interface TimelineState {
  active: ActiveStep | null;
  /** True if playback is paused. While paused, `getTimelinePosition()` reports
   *  fraction 0 so the playhead and position readout snap to the start of the
   *  current bar, matching DAW pause-then-reset semantics. */
  paused: boolean;
}

let state: TimelineState = { active: null, paused: false };

/**
 * Wall-clock scale factor applied to the baked step durations. The layer events
 * (`durationSec`, `cumulativeStartSec`, `totalDurationSec`) are baked in seconds
 * at the tempo present when `buildAllLayers` ran. When the user changes tempo
 * during playback we deliberately do NOT rebuild the Tone Parts (see
 * `useProgressionAudioPlayback`); instead the Tone Transport's BPM is updated,
 * which rescales every scheduled event's real-time position uniformly. This
 * scalar mirrors that rescale into the visual timeline so the playhead and
 * position readout track the audio instead of snapping to the stale baked
 * offsets at every bar boundary.
 *
 * `scale = buildTempoBpm / currentTempoBpm` — i.e. baked seconds × scale = real
 * seconds. Reset to 1 on `clearTimeline()` (which fires on every Part rebuild),
 * so a fresh build always starts unscaled.
 */
let scale = 1;

export interface TimelinePosition {
  stepIndex: number;
  /** Position across total duration, 0..1. */
  globalFraction: number; // 0..1 across total duration
  /** Position within current step, 0..1. */
  localFraction: number;  // 0..1 within current step
  paused: boolean;
  totalDurationSec: number;
}

/**
 * Set the currently-playing step. Called by the audio scheduler whenever it
 * schedules audio for a new chord. The `audioStartTime` must be the same
 * `AudioContext` time that the audio events were scheduled at, so the
 * visual fraction matches what the user hears.
 */
export function setActiveStep(
  stepIndex: number,
  audioStartTime: number,
  durationSec: number,
  cumulativeStartSec: number,
  totalDurationSec: number,
): void {
  state = {
    active: { stepIndex, audioStartTime, durationSec, cumulativeStartSec, totalDurationSec },
    paused: false,
  };
}

/**
 * Mark the timeline paused. The current step is preserved so callers can
 * resume from the same chord; the reported fraction snaps to 0 so the
 * playhead and position readout reset to the start of the current bar.
 */
export function pauseTimeline(): void {
  if (!state.active || state.paused) return;
  state = { ...state, paused: true };
}

/**
 * Resume playback by anchoring the current step's start to "now" on the
 * AudioContext clock. The caller should also rebuild any scheduled audio
 * starting at the same `now + lead` time so visual and audio start
 * together at beat 0.
 */
export function resumeTimelineAtCurrentTime(): void {
  if (!state.active) return;
  const now = getAudioTime?.();
  if (now === undefined) {
    state = { ...state, paused: false };
    return;
  }
  state = {
    active: { ...state.active, audioStartTime: now },
    paused: false,
  };
}

/**
 * Set the live wall-clock scale factor (`buildTempoBpm / currentTempoBpm`).
 * Called from the playback hook's tempo effect so the visual timeline matches
 * the Tone Transport's rescaled audio after a live tempo change. Ignores
 * non-finite or non-positive values, falling back to 1 (unscaled).
 */
export function setTimelineScale(nextScale: number): void {
  scale = Number.isFinite(nextScale) && nextScale > 0 ? nextScale : 1;
}

/** Forget the active step. Use on stop / blocked / progression-disabled. */
export function clearTimeline(): void {
  state = { active: null, paused: false };
  scale = 1;
}

/**
 * Current position relative to the active step, or `null` if no step is
 * playing yet. The fraction is allowed to be slightly negative or exceed 1.0; 
 * consumers compute `stepStartBar + fraction * stepBars` for the smooth bar position, 
 * which extrapolates seamlessly across chord boundaries while waiting for React to sync,
 * even if the step advancement timer fires slightly early.
 */
export function getTimelinePosition(): TimelinePosition | null {
  if (!state.active) return null;
  // Baked seconds (build tempo) → real wall-clock seconds (current tempo).
  const durationSec = state.active.durationSec * scale;
  const cumulativeStartSec = state.active.cumulativeStartSec * scale;
  const totalDurationSec = state.active.totalDurationSec * scale;
  if (state.paused) {
    const localFraction = 0;
    const globalFraction = cumulativeStartSec / Math.max(0.001, totalDurationSec);
    return { stepIndex: state.active.stepIndex, globalFraction, localFraction, paused: true, totalDurationSec };
  }
  const now = getAudioTime?.();
  if (now === undefined) {
    const globalFraction = cumulativeStartSec / Math.max(0.001, totalDurationSec);
    return { stepIndex: state.active.stepIndex, globalFraction, localFraction: 0, paused: false, totalDurationSec };
  }
  const elapsed = now - state.active.audioStartTime;
  const localFraction = elapsed / Math.max(0.001, durationSec);
  const cumulativeElapsed = cumulativeStartSec + elapsed;
  const globalFraction = cumulativeElapsed / Math.max(0.001, totalDurationSec);

  return { stepIndex: state.active.stepIndex, globalFraction, localFraction, paused: false, totalDurationSec };
}

/**
 * True once the audio clock has crossed past the current step's end. Polled
 * by the React playback loop to advance `activeProgressionStepIndexAtom` at
 * the audio-accurate boundary.
 */
export function isCurrentStepFinished(): boolean {
  if (!state.active || state.paused) return false;
  const now = getAudioTime?.();
  if (now === undefined) return false;
  return (
    now
      >= state.active.audioStartTime + state.active.durationSec * scale
  );
}

/**
 * Milliseconds until the current step ends on the audio clock, clamped to 0.
 * Returns `null` when there is no active, running timeline step yet.
 */
export function getTimeUntilCurrentStepEndMs(): number | null {
  if (!state.active || state.paused) return null;
  const now = getAudioTime?.();
  if (now === undefined) return null;
  return Math.max(
    0,
    (state.active.audioStartTime + state.active.durationSec * scale - now) * 1000,
  );
}

/** Test-only reset; vitest modules persist across tests in the same file. */
export function _resetTimelineForTests(): void {
  state = { active: null, paused: false };
  scale = 1;
  getAudioTime = null;
}

