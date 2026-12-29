import { useAtom, useAtomValue } from "jotai";
import { VolumeX, X } from "lucide-react";
import {
  audioErrorAtom,
  audioOutputWedgedAtom,
  audioWarningDismissedAtom,
} from "@fretflow/fretboard/store/audioAtoms";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./AudioWarningBanner.module.css";

/**
 * Dismissible inline mobile hint shown only when Web Audio reports a blocked
 * error or wedged output session (e.g. iOS Silent Mode / Bluetooth routing).
 */
export function AudioWarningBanner() {
  const { t } = useTranslation();
  const audioError = useAtomValue(audioErrorAtom);
  const audioOutputWedged = useAtomValue(audioOutputWedgedAtom);
  const [dismissed, setDismissed] = useAtom(audioWarningDismissedAtom);

  if (dismissed || (!audioError && !audioOutputWedged)) {
    return null;
  }

  return (
    <div
      className={styles.banner}
      role="status"
      data-testid="audio-warning-banner"
    >
      <span className={styles.message}>
        <VolumeX size={16} aria-hidden="true" />
        <span>{t("mobileShell.audioWarning")}</span>
      </span>
      <button
        type="button"
        className={styles.dismiss}
        data-testid="audio-warning-dismiss"
        aria-label={t("common.dismiss")}
        onClick={() => setDismissed(true)}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
