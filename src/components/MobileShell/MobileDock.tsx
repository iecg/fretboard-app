import { useAtom } from "jotai";
import { LoaderCircle, Play, Square } from "lucide-react";
import { mobilePanelAtom, type MobilePanelId } from "@fretflow/fretboard/store/uiAtoms";
import { usePlaybackTransportModel } from "@fretflow/fretboard/hooks/usePlaybackTransportModel";
import { useTranslation } from "../../hooks/useTranslation";
import { INSPECTOR_TABS, type InspectorTabId } from "../Inspector/tabs";
import { TransportButton } from "../TransportBar/TransportButton";
import transportStyles from "../TransportBar/TransportBar.module.css";
import styles from "./MobileDock.module.css";

/** Maps the shared Inspector tab ids onto the dock's panel ids. */
const TAB_TO_PANEL: Record<InspectorTabId, Exclude<MobilePanelId, "none">> = {
  view: "overlay",
  song: "song",
};

/**
 * Fixed tab bar at the bottom of the mobile shell: panel toggles (Overlay / Song)
 * flanking a centered thumb-zone Play/Stop button sourced from the shared
 * `usePlaybackTransportModel` hook.
 */
export function MobileDock() {
  const { t } = useTranslation();
  const [panel, setPanel] = useAtom(mobilePanelAtom);
  const {
    progressionPlaying,
    progressionPlaybackLoading,
    playStopDisabled,
    playStopLabelKey,
    handlePlayStopClick,
  } = usePlaybackTransportModel();

  const progressionLabel = t("inspector.groupProgression").toLocaleLowerCase();
  const playStopLabel = `${t(playStopLabelKey)} ${progressionLabel}`;

  const renderToggle = (tab: (typeof INSPECTOR_TABS)[number]) => {
    const target = TAB_TO_PANEL[tab.id];
    const open = panel === target;
    return (
      <button
        key={tab.id}
        type="button"
        id={`dock-toggle-${target}`}
        data-testid={`dock-toggle-${target}`}
        className={styles.toggle}
        data-state={open ? "open" : "closed"}
        aria-expanded={open}
        aria-controls={`mobile-${target}-panel`}
        onClick={() => setPanel(open ? "none" : target)}
      >
        {tab.icon}
        <span>{t(`inspector.${tab.labelKey}`)}</span>
      </button>
    );
  };

  return (
    <div
      className={styles.dock}
      role="group"
      aria-label={t("mobileDock.label")}
      data-testid="mobile-dock"
      data-placement="sheet"
    >
      <div className={styles.toggleRow}>
        {INSPECTOR_TABS[0] && renderToggle(INSPECTOR_TABS[0])}
        <div className={styles.playSlot}>
          <TransportButton
            size="touch"
            active={progressionPlaying}
            className={transportStyles.playButton}
            onClick={handlePlayStopClick}
            disabled={playStopDisabled}
            aria-label={playStopLabel}
            aria-busy={progressionPlaybackLoading || undefined}
            data-testid="dock-play"
          >
            {progressionPlaybackLoading && progressionPlaying ? (
              <LoaderCircle size={18} strokeWidth={2.4} aria-hidden="true" className={styles.spinIcon} />
            ) : progressionPlaying ? (
              <Square size={16} strokeWidth={2.4} aria-hidden="true" fill="currentColor" />
            ) : (
              <Play size={16} strokeWidth={2.4} aria-hidden="true" fill="currentColor" />
            )}
          </TransportButton>
        </div>
        {INSPECTOR_TABS[1] && renderToggle(INSPECTOR_TABS[1])}
      </div>
    </div>
  );
}
