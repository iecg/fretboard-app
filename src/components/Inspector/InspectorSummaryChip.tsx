import { useAtomValue } from "jotai";
import clsx from "clsx";
import { CAGED_SHAPES } from "@fretflow/core";
import { scaleLabelAtom } from "@fretflow/fretboard/store/scaleAtoms";
import {
  fingeringPatternAtom,
  cagedShapesAtom,
  type FingeringPattern,
} from "@fretflow/fretboard/store/fingeringAtoms";
import {
  practiceLensAtom,
  type PracticeLens,
} from "@fretflow/fretboard/store/practiceLensAtoms";
import { chordShortLabelAtom } from "@fretflow/fretboard/store/chordOverlayAtoms";
import { activeChordCachedDegreeAtom } from "@fretflow/fretboard/store/songStateAtoms";
import { useTranslation } from "../../hooks/useTranslation";
import type { InspectorTabId } from "./tabs";
import styles from "./InspectorSummaryChip.module.css";

const EMPTY = "—";

interface InspectorSummaryChipProps {
  activeTab: InspectorTabId;
  onSelectTab: (tab: InspectorTabId) => void;
}

export function InspectorSummaryChip({
  activeTab,
  onSelectTab,
}: InspectorSummaryChipProps) {
  const { t } = useTranslation();
  const scaleLabel = useAtomValue(scaleLabelAtom);
  const pattern = useAtomValue(fingeringPatternAtom);
  const cagedShapes = useAtomValue(cagedShapesAtom);
  const lens = useAtomValue(practiceLensAtom);
  const chordShortLabel = useAtomValue(chordShortLabelAtom);
  const chordDegree = useAtomValue(activeChordCachedDegreeAtom);

  const patternLabels: Record<FingeringPattern, string> = {
    none: t("summaryChip.patternNone"),
    caged: t("summaryChip.patternCaged"),
    "3nps": t("summaryChip.pattern3nps"),
    "one-string": t("summaryChip.patternOneString"),
    "two-strings": t("summaryChip.patternTwoStrings"),
  };

  const patternValue =
    pattern === "caged"
      ? `${patternLabels.caged} ${CAGED_SHAPES.filter((s) => cagedShapes.has(s)).join("") || EMPTY}`
      : patternLabels[pattern];

  const lensLabels: Record<PracticeLens, string> = {
    root: t("inspector.lensRoot"),
    guide: t("inspector.lensGuide"),
    common: t("inspector.lensCommon"),
  };

  const chordValue = chordShortLabel
    ? chordDegree
      ? `${chordDegree} · ${chordShortLabel}`
      : chordShortLabel
    : EMPTY;

  const segments: Array<{
    id: string;
    label: string;
    value: string;
    tab: InspectorTabId;
  }> = [
    {
      id: "key",
      label: t("statusBar.key"),
      value: scaleLabel || EMPTY,
      tab: "song",
    },
    {
      id: "pattern",
      label: t("statusBar.pattern"),
      value: patternValue,
      tab: "view",
    },
    {
      id: "lens",
      label: t("inspector.lensLabel"),
      value: lensLabels[lens],
      tab: "view",
    },
    {
      id: "chord",
      label: t("statusBar.chord"),
      value: chordValue,
      tab: "song",
    },
  ];

  return (
    <div
      className={styles.chip}
      role="group"
      aria-label={t("summaryChip.label")}
      data-testid="inspector-summary-chip"
    >
      {segments.map((seg, index) => (
        <span key={seg.id} className={styles.item}>
          {index > 0 && (
            <span className={styles.sep} aria-hidden="true">
              ·
            </span>
          )}
          <button
            type="button"
            data-testid={`inspector-summary-${seg.id}`}
            className={clsx(
              styles.segment,
              activeTab === seg.tab && styles.segmentCurrentTab,
            )}
            onClick={() => onSelectTab(seg.tab)}
            aria-label={`${seg.label}: ${seg.value}`}
            title={`${seg.label}: ${seg.value}`}
          >
            <span className={styles.label} aria-hidden="true">
              {seg.label}
            </span>
            <span className={styles.value}>{seg.value}</span>
          </button>
        </span>
      ))}
    </div>
  );
}
