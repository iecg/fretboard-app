import { NOTE_BUBBLE_RATIO } from "@fretflow/core";
import { getFretboardScale, getWireX } from "../FretboardSVG/fretboardGeometry";

export interface FretRangeInput {
  scrollLeft: number;
  clientWidth: number;
  startFret: number;
  endFret: number;
  maxFret: number;
  neckWidth: number;
  stringRowPx: number;
}

export interface FretRangeState {
  firstFret: number;
  lastFret: number;
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

/**
 * Computes the visible fret span and horizontal scroll edge availability
 * from the fretboard container's scroll geometry.
 */
export function computeVisibleFretRange({
  scrollLeft,
  clientWidth,
  startFret,
  endFret,
  maxFret,
  neckWidth,
  stringRowPx,
}: FretRangeInput): FretRangeState {
  if (clientWidth <= 0 || neckWidth <= 0) {
    return {
      firstFret: startFret,
      lastFret: startFret,
      canScrollLeft: false,
      canScrollRight: false,
    };
  }

  const maxScroll = Math.max(0, neckWidth - clientWidth);
  const clampedScrollLeft = Math.max(0, Math.min(scrollLeft, maxScroll));
  const viewRight = clampedScrollLeft + clientWidth;
  const noteBubblePx = Math.max(1, Math.round(stringRowPx * NOTE_BUBBLE_RATIO));

  const { openColumnWidth, scalePx, scaleLeftAnchor } = getFretboardScale(
    startFret,
    endFret,
    neckWidth,
    noteBubblePx,
  );

  const wireX = (wireIndex: number): number =>
    getWireX(wireIndex, startFret, openColumnWidth, scalePx, scaleLeftAnchor);

  const upperFret = Math.min(maxFret, Math.max(startFret, endFret - 1));
  let firstFret = upperFret;
  let lastFret = startFret;

  for (let fret = startFret; fret <= upperFret; fret++) {
    const left = fret === 0 ? 0 : wireX(fret - 1);
    const right = wireX(fret);
    const center = (left + right) / 2;
    if (center >= clampedScrollLeft && center <= viewRight) {
      if (fret < firstFret) firstFret = fret;
      if (fret > lastFret) lastFret = fret;
    }
  }

  if (firstFret > lastFret) {
    firstFret = startFret;
    lastFret = upperFret;
  }

  return {
    firstFret,
    lastFret,
    canScrollLeft: clampedScrollLeft > 2,
    canScrollRight: clampedScrollLeft < maxScroll - 2,
  };
}
