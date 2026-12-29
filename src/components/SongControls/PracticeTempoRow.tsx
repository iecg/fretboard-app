import { useAtom } from "jotai";
import { countInEnabledAtom, tempoRampAtom } from "@fretflow/fretboard/store/audioAtoms";
import clsx from "clsx";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./PracticeTempoRow.module.css";

/**
 * Compact practice-trainer controls mounted inside the Song tab's Time card:
 * - 1-bar metronome count-in toggle
 * - Tempo ramp speed-trainer toggle (+step BPM every N loops up to maxBpm)
 */
export function PracticeTempoRow() {
  const { t } = useTranslation();
  const [countInEnabled, setCountInEnabled] = useAtom(countInEnabledAtom);
  const [tempoRamp, setTempoRamp] = useAtom(tempoRampAtom);

  return (
    <div className={styles.row} role="group" aria-label={t("practiceTempo.groupLabel")}>
      <button
        type="button"
        data-testid="count-in-toggle"
        aria-pressed={countInEnabled}
        className={clsx(styles.chip, countInEnabled && styles.chipActive)}
        onClick={() => setCountInEnabled((v) => !v)}
        title={t("practiceTempo.countInTitle")}
      >
        {t("practiceTempo.countIn")}
      </button>
      <button
        type="button"
        data-testid="tempo-ramp-toggle"
        aria-pressed={tempoRamp.enabled}
        className={clsx(styles.chip, tempoRamp.enabled && styles.chipActive)}
        onClick={() =>
          setTempoRamp((prev) => ({ ...prev, enabled: !prev.enabled }))
        }
        title={t("practiceTempo.rampTitle")}
      >
        {t("practiceTempo.ramp")}
      </button>
      {tempoRamp.enabled && (
        <span className={styles.summary} data-testid="tempo-ramp-summary">
          +{tempoRamp.stepBpm} / {tempoRamp.everyLoops} {t("practiceTempo.loopsWord")} · {t("practiceTempo.maxWord")} {tempoRamp.maxBpm}
        </span>
      )}
    </div>
  );
}
