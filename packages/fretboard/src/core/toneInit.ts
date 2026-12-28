let started = false;

/**
 * Ensures Tone.js is started exactly once. Must be invoked from a user
 * gesture handler (click, keypress, etc.) so the underlying AudioContext
 * is allowed to resume in browsers that block autoplay.
 *
 * Subsequent calls are no-ops while the AudioContext remains running.
 * If the context is re-suspended (e.g. Safari idle suspension), this
 * will re-attempt Tone.start() on a later user gesture.
 */
/**
 * Opts out of iOS Safari's default "ambient" audio session (which is muted by
 * the hardware Ring/Silent switch). Must run synchronously inside a user
 * gesture handler before any async boundary on iOS Safari 16.4+.
 */
export function enablePlaybackAudioSession(): void {
  if (typeof navigator === "undefined") return;
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type !== "playback") {
      nav.audioSession.type = "playback";
    }
  } catch {
    // Ignore read-only or unsupported audioSession implementations.
  }
}

export async function ensureToneStarted(): Promise<void> {
  enablePlaybackAudioSession();
  const Tone = await import("tone");
  if (started) {
    // Safari re-suspends AudioContext after extended idle. Detect and
    // re-call Tone.start() on the next user gesture so audio resumes.
    try {
      if (Tone.getContext().state === "running") return;
    } catch {
      // Context unavailable; fall through to Tone.start().
    }
  }
  await Tone.start();
  started = true;
}

/**
 * Test-only hook: reset the gating singleton so tests can re-exercise
 * the first-call path. Not part of the public runtime API.
 */
export function __resetToneStartedForTests(): void {
  started = false;
}
