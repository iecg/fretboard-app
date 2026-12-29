import { useAtom } from "jotai";
import { countInEnabledAtom, tempoRampAtom } from "@fretflow/fretboard/store/audioAtoms";
import clsx from "clsx";
import styles from "./PracticeTempoRow.module.css";

/**
 * Compact practice-trainer controls mounted inside the Song tab's Time card:
 * - 1-bar metronome count-in toggle
 * - Tempo ramp speed-trainer toggle (+step BPM every N loops up to maxBpm)
 */
export function PracticeTempoRow() {
  const [countInEnabled, setCountInEnabled] = useAtom(countInEnabledAtom);
  const [tempoRamp, setTempoRamp] = useAtom(tempoRampAtom);

  return (
    <div className={styles.row} role="group" aria-label="Practice tempo options">
      <button
        type="button"
        data-testid="count-in-toggle"
        aria-pressed={countInEnabled}
        className={clsx(styles.chip, countInEnabled && styles.chipActive)}
        onClick={() => setCountInEnabled((v) => !v)}
        title="Play a 1-bar metronome count-in before bar 1"
      >
        Count-in
      </button>
      <button
        type="button"
        data-testid="tempo-ramp-toggle"
        aria-pressed={tempoRamp.enabled}
        className={clsx(styles.chip, tempoRamp.enabled && styles.chipActive)}
        onClick={() =>
          setTempoRamp((prev) => ({ ...prev, enabled: !prev.enabled }))
        }
        title="Automatically increase tempo after every N loops"
      >
        Ramp
      </button>
      {tempoRamp.enabled && (
        <span className={styles.summary} data-testid="tempo-ramp-summary">
          +{tempoRamp.stepBpm} / {tempoRamp.everyLoops} loops · max {tempoRamp.maxBpm}
        </span>
      )}
    </div>
  );
}
