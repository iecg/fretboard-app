import clsx from "clsx";
import { Info } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./BoardLegend.module.css";

export interface BoardLegendProps {
  visible: boolean;
  onToggle: () => void;
  className?: string;
}

/**
 * Compact, toggleable inline legend explaining fretboard marker roles without
 * requiring users to leave the board for the Help modal.
 */
export function BoardLegend({ visible, onToggle, className }: BoardLegendProps) {
  const { t } = useTranslation();

  return (
    <div className={clsx(styles.container, className)}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={visible}
        data-testid="board-legend-toggle"
        onClick={onToggle}
      >
        <Info size={14} aria-hidden="true" />
        <span>{t("boardLegend.toggle")}</span>
      </button>

      {visible && (
        <div
          className={styles.strip}
          role="region"
          aria-label={t("boardLegend.label")}
          data-testid="board-legend-strip"
        >
          <span className={styles.item}>
            <span className={clsx(styles.swatch, styles.swatchRoot)} aria-hidden="true">
              R
            </span>
            <span>{t("boardLegend.root")}</span>
          </span>
          <span className={styles.item}>
            <span className={clsx(styles.swatch, styles.swatchGuide)} aria-hidden="true">
              3
            </span>
            <span>{t("boardLegend.guide")}</span>
          </span>
          <span className={styles.item}>
            <span className={clsx(styles.swatch, styles.swatchChord)} aria-hidden="true">
              5
            </span>
            <span>{t("boardLegend.chord")}</span>
          </span>
          <span className={styles.item}>
            <span className={clsx(styles.swatch, styles.swatchScale)} aria-hidden="true">
              2
            </span>
            <span>{t("boardLegend.scale")}</span>
          </span>
          <span className={styles.item}>
            <span className={clsx(styles.swatch, styles.swatchChromatic)} aria-hidden="true" />
            <span>{t("boardLegend.chromatic")}</span>
          </span>
          <span className={styles.item}>
            <span className={clsx(styles.swatch, styles.swatchNext)} aria-hidden="true" />
            <span>{t("boardLegend.next")}</span>
          </span>
        </div>
      )}
    </div>
  );
}
