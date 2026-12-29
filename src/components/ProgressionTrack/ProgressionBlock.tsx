import { memo, useMemo, useRef, type CSSProperties, type MouseEvent } from "react";
import { useAtomValue, useSetAtom, type Atom } from "jotai";
import type { ProgressionStep } from "@fretflow/fretboard/progressions/progressionDomain";
import { formatProgressionDurationLabel, resolveProgressionStep } from "@fretflow/fretboard/progressions/progressionDomain";
import { scaleNameAtom, rootNoteAtom, preferFlatsAtom } from "@fretflow/fretboard/store/scaleAtoms";
import { previewChordAtom } from "@fretflow/fretboard/store/chordOverlayAtoms";
import styles from "./ProgressionTrack.module.css";

const LONG_PRESS_MS = 450;

interface ProgressionBlockProps {
  stepAtom: Atom<ProgressionStep>;
  index: number;
  active: boolean;
  inLoopRange?: boolean;
  durationBars: number;
  startPercent: number;
  widthPercent: number;
  onSelect: (index: number, shiftKey?: boolean) => void;
  onLongPress?: (index: number) => void;
  disablePreview?: boolean;
}

/**
 * A single chord block in the progression timeline. Memoized so it only
 * re-renders when its own props change — this keeps the per-tick render
 * cost of the surrounding track from cascading through the block list.
 *
 * In practice each block re-renders at most when:
 *  - The active step index moves into or out of this block (`active` flip).
 *  - The user edits the progression (new step data).
 * Sub-step playhead motion no longer touches this subtree.
 */
function ProgressionBlockComponent({
  stepAtom,
  index,
  active,
  inLoopRange = false,
  durationBars,
  startPercent,
  widthPercent,
  onSelect,
  onLongPress,
  disablePreview = false,
}: ProgressionBlockProps) {
  const step = useAtomValue(stepAtom);
  const scaleName = useAtomValue(scaleNameAtom);
  const rootNote = useAtomValue(rootNoteAtom);
  const preferFlats = useAtomValue(preferFlatsAtom);
  const setPreviewChord = useSetAtom(previewChordAtom);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);

  const resolvedStep = useMemo(() => {
    return resolveProgressionStep(step, scaleName, rootNote, index, preferFlats);
  }, [step, scaleName, rootNote, index, preferFlats]);

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerEnter = () => {
    if (disablePreview || resolvedStep.unavailable || !resolvedStep.root || !resolvedStep.quality) return;
    setPreviewChord({ root: resolvedStep.root, quality: resolvedStep.quality });
  };

  const handlePointerDown = () => {
    if (!onLongPress) return;
    longPressFiredRef.current = false;
    cancelLongPress();
    longPressTimerRef.current = setTimeout(() => {
      longPressFiredRef.current = true;
      onLongPress(index);
    }, LONG_PRESS_MS);
  };

  const handlePointerLeave = () => {
    cancelLongPress();
    setPreviewChord(null);
  };

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    setPreviewChord(null);
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    onSelect(index, e.shiftKey);
  };

  const duration = formatProgressionDurationLabel(resolvedStep.duration);
  return (
    <button
      type="button"
      className={styles.block}
      style={{
        "--duration-bars": String(durationBars),
        left: `${startPercent}%`,
        width: `calc(${widthPercent}% - 3px)`,
      } as CSSProperties}
      data-active={active ? "true" : undefined}
      data-loop-selected={inLoopRange ? "true" : undefined}
      data-unavailable={resolvedStep.unavailable ? "true" : undefined}
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelLongPress}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={cancelLongPress}
      onClick={handleClick}
      aria-label={`Step ${index + 1}, ${resolvedStep.degree}, ${resolvedStep.resolvedChordLabel ?? "Unavailable"}, ${duration}${active ? ", active" : ""}${inLoopRange ? ", in loop range" : ""}`}
    >
      <span className={styles.degreeBadge}>{resolvedStep.degree}</span>
      <span className={styles.blockText}>
        <span
          className={styles.chordName}
          title={resolvedStep.resolvedChordLabel ?? resolvedStep.unavailableReason ?? undefined}
        >
          {resolvedStep.shortChordLabel ?? resolvedStep.unavailableReason}
        </span>
        <span className={styles.duration}>{duration}</span>
      </span>
    </button>
  );
}

export const ProgressionBlock = memo(ProgressionBlockComponent);
