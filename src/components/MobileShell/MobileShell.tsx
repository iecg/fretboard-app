import { type ReactNode } from "react";
import { useAtomValue } from "jotai";
import { useTranslation } from "../../hooks/useTranslation";
import { mobilePanelAtom } from "@fretflow/fretboard/store/uiAtoms";
import { StageZoomControl } from "./StageZoomControl";
import { StageHeightControl } from "./StageHeightControl";
import styles from "./MobileShell.module.css";

interface MobileShellProps {
  /** Fretboard stage content. */
  children: ReactNode;
  /** Optional global banners (shared-link, install) rendered above the header. */
  banners?: ReactNode;
  header: ReactNode;
  /** Always-visible playback strip (ShellTransport) — under the header. */
  transport: ReactNode;
  /** Progression chip strip. */
  track: ReactNode;
  /** Non-modal panels (MobileOverlayPanel / MobileSongPanel) — anchored above the dock. */
  panel: ReactNode;
  /** Fixed bottom dock (MobileDock). */
  dock: ReactNode;
  layoutTier: string;
  layoutVariant: string;
}

/**
 * Fixed, non-scrolling mobile app surface. Owns only structure: compact
 * header, transport strip, progression strip, fretboard stage (fills the
 * remaining height), the panel slot, and the bottom dock tab bar. All
 * behavior lives in the shared components passed in.
 */
export function MobileShell({
  children,
  banners,
  header,
  transport,
  track,
  panel,
  dock,
  layoutTier,
  layoutVariant,
}: MobileShellProps) {
  const { t } = useTranslation();
  // Stage spacing tracks the open panel so the fretboard centers in the band
  // that is actually visible — see the data-mobile-panel rules in the CSS.
  const mobilePanel = useAtomValue(mobilePanelAtom);
  return (
    <div
      className={styles.shell}
      data-layout-tier={layoutTier}
      data-layout-variant={layoutVariant}
      data-mobile-panel={mobilePanel}
      data-testid="mobile-shell"
    >
      {banners}
      <div className={styles.topBar}>
        <div className={styles.header}>{header}</div>
        <div className={styles.transport}>{transport}</div>
      </div>
      <div className={styles.track}>{track}</div>
      <main
        aria-label={t("mobileShell.stageLabel")}
        className={styles.stage}
        data-testid="mobile-stage"
      >
        <div className={styles.stageBoard}>{children}</div>
        <div className={styles.stageControls}>
          <StageHeightControl />
          <StageZoomControl />
        </div>
      </main>
      {panel}
      {dock}
    </div>
  );
}
