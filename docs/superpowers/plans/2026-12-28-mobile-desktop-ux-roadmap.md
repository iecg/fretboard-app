# Mobile & Desktop UX Roadmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver 14 prioritized mobile, desktop, and cross-platform UX improvements to make FretFlow more useful, intuitive, and valuable for daily guitar practice — one independently shippable task/PR at a time.

**Architecture:** Each task ships on its own short-lived branch/PR following FretFlow's trunk-based workflow (`main` = trunk). Pure domain logic and shared Jotai atoms live in `@fretflow/core` and `@fretflow/fretboard/src/store/`; app-shell UI lives in `src/components/`. Every task keeps scale and chord color domains independent and preserves all `docs/design/mobile-ui-contract.md` rules.

**Tech Stack:** React 19, TypeScript, Jotai, CSS Modules, Radix UI, Lucide icons, Motion (`motion/react`), Tone.js, Vitest + Testing Library + `vitest-axe`, Playwright visual regression.

**Spec:** User-approved UX audit recommendations from the 2026-12-28 mobile/desktop audit conversation.

## Global Constraints

- **Package boundaries:** No imports from `src/` or `import.meta` inside `packages/fretboard/` (`pnpm run lint` enforces `scripts/check-fretboard-boundaries.mjs`).
- **Tokens & Mobile Contract:** Every `var(--x)` must resolve (`pnpm run ui:tokens`). Respect `docs/design/mobile-ui-contract.md` (T1–T4, P1–P3, L1–L5, Z1–Z2).
- **Touch targets:** All mobile interactive controls must be `>= 44×44px` (`var(--size-touch-target)`).
- **Domain separation:** Scale and chord visibility/color state remain independent.
- **PR checks:** Every PR must pass `pnpm run lint`, `pnpm run test`, `pnpm run build` (when touching types/imports/build), use a Conventional Commit PR title with subject `<= 72` chars, and **update affected visual regression snapshots in the same PR** whenever the UI changes (per `AGENTS.md`).
- **Mobile performance:** Do not re-introduce full-neck `<feTurbulence>` noise layers, per-note `<feDropShadow>` filters, or `background-attachment: fixed` on mobile/`tablet-split`.
- **Execution order:** Implement strictly **one task at a time** — verify, open PR, merge, sync `main`, then start the next task.

## Review Focus

- **Keyboard shortcuts inside inputs/selects:** Typing `Space`, `M`, `L`, or digits `1`–`5` inside a focused text input, `<select>`, or Radix dialog must never hijack input or trigger playback/navigation.
- **Mobile landscape & compact heights (`<= 430px` tall):** Portrait-to-landscape rotation must never trap a user behind an uncloseable panel or leave the fretboard shorter than usable touch rows.
- **Hover preview cleanup:** Leaving a chord chip, clicking to commit, pressing `Escape`, or starting playback must immediately clear any hover preview override so the board never gets stuck showing the wrong chord.
- **Loop range shrinking / deletion:** Deleting or reordering steps while a custom section loop `[start, end]` is active must clamp or clear the loop range instead of indexing out of bounds.
- **Saved progression corruption / quota:** Malformed JSON or `localStorage` quota errors in the custom progression notebook must fail gracefully without breaking preset loading or app boot.

---

## File Map (Overview Across Tasks)

- **New:**
  - `src/components/BoardLegend/BoardLegend.tsx` + `.module.css` + `.test.tsx` (Task 1)
  - `src/components/MobileShell/FretRangeIndicator.tsx` + `.module.css` + `.test.tsx` (Task 4)
  - `src/components/MobileShell/AudioWarningBanner.tsx` + `.module.css` + `.test.tsx` (Task 6)
  - `src/hooks/useKeyboardShortcuts.ts` + `.test.ts` (Task 8)
  - `src/components/ShortcutsModal/ShortcutsModal.tsx` + `.module.css` + `.test.tsx` (Task 8)
  - `src/components/Inspector/InspectorSummaryChip.tsx` + `.module.css` + `.test.tsx` (Task 10)
  - `packages/fretboard/src/store/savedProgressionsAtoms.ts` + `.test.ts` (Task 14)
- **Modified (per task):**
  - `packages/fretboard/src/components/FretboardSVG/FretboardSVG.module.css` (Task 2)
  - `src/components/MobileShell/MobileShell.module.css`, `MobileShell.tsx` (Task 3)
  - `packages/fretboard/src/components/Fretboard/Fretboard.module.css`, `Fretboard.tsx` (Task 4)
  - `src/components/MobileShell/MobileDock.tsx`, `MobileDock.module.css`, `MobilePanel.tsx` (Task 5)
  - `src/components/SongControls/SongControls.module.css` (Task 7)
  - `src/store/inspectorAtoms.ts`, `src/App.tsx`, `src/components/Inspector/Inspector.tsx` (Tasks 9–10)
  - `src/components/ProgressionTrack/*`, `packages/fretboard/src/store/progressionAtoms.ts` (Tasks 11–12)
  - `packages/fretboard/src/store/audioAtoms.ts`, `packages/fretboard/src/hooks/useProgressionAudioPlayback.ts` (Task 13)
  - `src/components/SongControls/SongControls.tsx` (Task 14)

---

### Task 1: Toggleable Inline Note-Role Legend Strip (Both)

**Files:**
- Create: `src/components/BoardLegend/BoardLegend.tsx`
- Create: `src/components/BoardLegend/BoardLegend.module.css`
- Test: `src/components/BoardLegend/BoardLegend.test.tsx`
- Modify: `src/App.tsx` (mount toggleable strip near the fretboard stage)
- Modify: `src/i18n/` (EN/ES labels for `R Root`, `3/7 Guide`, `◊ Chromatic`, `◯ Next`)

**Interfaces:**
- Produces: `BoardLegend({ visible: boolean; onToggle: () => void })` and persisted atom `showBoardLegendAtom` (`boolean`, default `false`).

- [ ] **Step 1: Write the failing test** (`BoardLegend.test.tsx`) asserting collapsed button renders by default, clicking expands all 4 role chips with `aria-expanded="true"`, and `vitest-axe` reports 0 violations.
- [ ] **Step 2: Run test to verify failure:** `pnpm vitest run src/components/BoardLegend/BoardLegend.test.tsx`
- [ ] **Step 3: Implement `BoardLegend` and wire `showBoardLegendAtom`** reusing `--fb-home-fill`, `--fb-guide-fill`, `--fb-neutral-stroke`, and `--note-incoming` tokens.
- [ ] **Step 4: Run tests, `ui:tokens`, `lint`, and `build`; update affected visual snapshots.**
- [ ] **Step 5: Commit & open PR:** `feat(ui): add toggleable inline note-role legend strip`

---

### Task 2: Recessed Scale-Tone Contrast Boost (Both)

**Files:**
- Modify: `packages/fretboard/src/components/FretboardSVG/FretboardSVG.module.css`
- Modify: `packages/fretboard/src/styles/fretboard-tokens.css` (only if needed)
- Test: `src/styles/__tests__/fbColorTokens.test.ts`

- [ ] **Step 1: Measure current dark/light contrast** of `.scale-only`, `.color-tone`, and `.note-inactive` hollow rings & labels against `#27180d` (dark mobile wood) and `#bb9264` (light mobile wood).
- [ ] **Step 2: Add targeted contrast test assertion** ensuring hollow label stroke/opacity stay legible above background while remaining visually subordinate to filled chord tones.
- [ ] **Step 3: Tune stroke-width / opacity** on recessed scale-tone roles (`1.7 → 1.9` / slightly brighter label fill on dark wood).
- [ ] **Step 4: Run tests, `ui:tokens`, `lint`; update affected visual snapshots.**
- [ ] **Step 5: Commit & open PR:** `fix(fretboard): improve recessed scale-tone badge contrast`

---

### Task 3: Playable Mobile Landscape Mode (Mobile)

**Files:**
- Modify: `src/components/MobileShell/MobileShell.module.css`
- Modify: `src/components/MobileShell/MobileShell.tsx`
- Modify: `packages/fretboard/src/layout/responsive.ts`
- Test: `packages/fretboard/src/layout/layout.test.tsx`, `src/components/MobileShell/MobileShell.test.tsx`

- [ ] **Step 1: Write failing tests** for landscape phone viewport (`667×375` / `844×390`): `MobileShell` stays interactive without rendering a blocking `role="alert"` rotate overlay, and row height stays usable (`>= 34px`).
- [ ] **Step 2: Run test to verify failure:** `pnpm vitest run src/components/MobileShell/MobileShell.test.tsx`
- [ ] **Step 3: Replace blocking `.rotateOverlay` display rule** with a compact `@media (max-width: 932px) and (max-height: 460px) and (orientation: landscape)` layout: hide secondary chrome when panels are closed, combine header + transport into a slim row, and give the fretboard full width + remaining height.
- [ ] **Step 4: Run tests, `ui:tokens`, `lint`, `build`; verify live at `844×390`; update visual snapshots.**
- [ ] **Step 5: Commit & open PR:** `feat(mobile): enable playable landscape fretboard mode`

---

### Task 4: Fretboard Edge Fade & Fret-Range Indicator Chip (Mobile)

**Files:**
- Create: `src/components/MobileShell/FretRangeIndicator.tsx` + `.module.css` + `.test.tsx`
- Modify: `packages/fretboard/src/components/Fretboard/Fretboard.module.css` (edge scroll fade affordance)
- Modify: `packages/fretboard/src/components/Fretboard/Fretboard.tsx` (emit visible `[firstFret, lastFret]` via callback or ref)

- [ ] **Step 1: Write failing unit tests** computing visible fret range from `scrollLeft`, `clientWidth`, and fret wire positions; verify chip renders e.g. `Frets 0–4` only when neck overflows horizontally.
- [ ] **Step 2: Run test to verify failure.**
- [ ] **Step 3: Implement `FretRangeIndicator` + subtle CSS scroll-edge fade** (mask/gradient with zero `backdrop-filter`).
- [ ] **Step 4: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 5: Commit & open PR:** `feat(mobile): add fret range chip and scroll edge fades`

---

### Task 5: Thumb-Zone Play Button & Swipe-to-Dismiss Drawers (Mobile)

**Files:**
- Modify: `src/components/MobileShell/MobileDock.tsx` + `.module.css` + `.test.tsx`
- Modify: `src/components/MobileShell/MobilePanel.tsx` + `.test.tsx`

- [ ] **Step 1: Write failing tests:**
  - `MobileDock.test.tsx`: Play/Stop button renders in the dock with `>= 44×44px` target and calls `usePlaybackTransportModel().handlePlayStopClick`.
  - `MobileOverlayPanel.test.tsx` / `MobileSongPanel.test.tsx`: dragging the panel header downward past threshold (`>= 80px`) calls `onClose()`.
- [ ] **Step 2: Run tests to verify failure.**
- [ ] **Step 3: Wire compact Play/Stop toggle in `MobileDock` and Motion `drag="y"` swipe-down dismiss on `MobilePanel` header** (keep body scrolling unimpeded; respect `prefers-reduced-motion`).
- [ ] **Step 4: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 5: Commit & open PR:** `feat(mobile): add dock play toggle and swipe-to-dismiss drawers`

---

### Task 6: Inline Audio Muted / Blocked Hint (Mobile)

**Files:**
- Create: `src/components/MobileShell/AudioWarningBanner.tsx` + `.module.css` + `.test.tsx`
- Modify: `packages/fretboard/src/store/audioAtoms.ts` (expose `audioWarningDismissedAtom` / reuse existing audio-error state)
- Modify: `src/App.tsx` (render inside `MobileShell` `banners` slot only when warning is active)

- [ ] **Step 1: Write failing tests:** hidden by default; shows concise guidance ("No sound? Check Silent Mode or Bluetooth output.") when audio stays suspended/blocked after a Play attempt; dismiss button hides it cleanly.
- [ ] **Step 2: Implement `AudioWarningBanner`** reusing existing banner styling and tokens.
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`, `build`.**
- [ ] **Step 4: Commit & open PR:** `feat(mobile): show dismissible hint when audio is blocked`

---

### Task 7: Song Drawer Row Tightening (Mobile)

**Files:**
- Modify: `src/components/SongControls/SongControls.module.css`
- Modify: `src/components/SongControls/SongControls.tsx` (only if `PresetMenu` prop adjustment is needed)
- Test: `src/components/SongControls/SongControls.module.css.test.ts`

- [ ] **Step 1: Add CSS test assertions** confirming full-width `PresetMenu` container and aligned progression toolbar row inside `[data-placement="sheet"]`.
- [ ] **Step 2: Update `[data-placement="sheet"]` rules** so `Sequence` fills the `PRESET` card width and the 5 progression buttons align cleanly without awkward empty left space.
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`; update visual snapshots.**
- [ ] **Step 4: Commit & open PR:** `fix(mobile): tighten Song drawer preset and toolbar layout`

---

### Task 8: Desktop Keyboard Shortcuts & Cheatsheet Modal (Desktop)

**Files:**
- Create: `src/hooks/useKeyboardShortcuts.ts` + `.test.ts`
- Create: `src/components/ShortcutsModal/ShortcutsModal.tsx` + `.module.css` + `.test.tsx`
- Modify: `src/App.tsx` (register hook + mount modal)

**Shortcuts:**
- `Space`: Play / Stop progression
- `ArrowLeft` / `ArrowRight`: Previous / Next progression chord
- `L`: Toggle loop
- `M`: Toggle mute
- `1`–`5`: Select CAGED shapes (C, A, G, E, D)
- `?`: Open / close shortcuts cheatsheet modal

- [ ] **Step 1: Write failing tests** covering every shortcut AND verifying shortcuts are **ignored** when `event.target` is an `input`, `textarea`, `select`, `[contenteditable]`, or when a Radix dialog/popover is open.
- [ ] **Step 2: Implement `useKeyboardShortcuts` and `ShortcutsModal`** (using `AdaptiveModal`).
- [ ] **Step 3: Run tests (`vitest-axe` included), `ui:tokens`, `lint`, `build`.**
- [ ] **Step 4: Commit & open PR:** `feat(desktop): add keyboard shortcuts and cheatsheet modal`

---

### Task 9: Focus ("Practice") Mode Toggle (Desktop & Tablet)

**Files:**
- Modify: `src/store/inspectorAtoms.ts` (add `focusModeAtom`, default `false`)
- Modify: `src/components/AppHeader/AppHeader.tsx` (add toggle button with `aria-pressed`)
- Modify: `src/App.tsx`, `src/styles/App.css`
- Test: `src/components/AppHeader/AppHeader.test.tsx`, `src/App.test.tsx`

- [ ] **Step 1: Write failing tests** verifying toggling Focus Mode hides the Inspector chrome and expands the fretboard + progression track; pressing `F` or clicking again restores it.
- [ ] **Step 2: Implement `focusModeAtom` and layout toggle.**
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 4: Commit & open PR:** `feat(ui): add practice focus mode toggle`

---

### Task 10: Pinned Active-State Summary Chip in Inspector (Desktop)

**Files:**
- Create: `src/components/Inspector/InspectorSummaryChip.tsx` + `.module.css` + `.test.tsx`
- Modify: `src/components/Inspector/Inspector.tsx`

- [ ] **Step 1: Write failing test** verifying chip displays current key/scale, pattern, lens, and active chord while on either tab, and clicking a segment switches to the owning tab.
- [ ] **Step 2: Implement `InspectorSummaryChip`** inside `Inspector.tsx` header area.
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 4: Commit & open PR:** `feat(desktop): show pinned active summary chip in Inspector`

---

### Task 11: Interactive Chord Hover Preview (Desktop)

**Files:**
- Modify: `packages/fretboard/src/store/chordOverlayAtoms.ts` (add ephemeral `previewChordAtom`, default `null`)
- Modify: `src/components/ProgressionTrack/` (set/clear on `pointerenter`/`pointerleave`/`click`)
- Modify: `src/components/SongControls/ChordSuggestions.tsx` (same)
- Test: `packages/fretboard/src/store/chordOverlayAtoms.test.ts`

- [ ] **Step 1: Write failing tests:** hovering sets preview state without mutating `progressionStepsAtom`; `pointerleave`, `Escape`, click-to-commit, and playback start all clear it to `null`.
- [ ] **Step 2: Implement `previewChordAtom`** and wire read precedence when non-null (without modifying persisted scale/chord atoms).
- [ ] **Step 3: Run tests, `lint`, `build`.**
- [ ] **Step 4: Commit & open PR:** `feat(desktop): preview chord tones on chip hover`

---

### Task 12: Section / Bar-Range Looping (Both)

**Files:**
- Modify: `packages/fretboard/src/store/progressionAtoms.ts` (add `progressionLoopRangeAtom: [number, number] | null`)
- Modify: `packages/fretboard/src/hooks/useProgressionAudioPlayback.ts` (respect range boundaries when looping)
- Modify: `src/components/ProgressionTrack/` (Shift-click / long-press selection + visual loop bracket)
- Test: `packages/fretboard/src/store/progressionAtoms.test.ts`, `packages/fretboard/src/hooks/useProgressionAudioPlayback.test.tsx`

- [ ] **Step 1: Write failing tests:** setting range `[1, 2]` loops only those steps; deleting or reordering steps clamps/clears an out-of-bounds range safely.
- [ ] **Step 2: Implement range atom, clamping on mutations, playback scheduling, and track bracket indicator.**
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 4: Commit & open PR:** `feat(progression): add section looping for selected chords`

---

### Task 13: 1-Bar Count-In & Tempo Ramp Speed Trainer (Both)

**Files:**
- Modify: `packages/fretboard/src/store/audioAtoms.ts` (`countInEnabledAtom`, `tempoRampAtom`)
- Modify: `packages/fretboard/src/hooks/useProgressionAudioPlayback.ts` (schedule 1-bar click count-in before bar 1; increment BPM by `step` every `everyLoops` capped at max BPM)
- Modify: `src/components/SongControls/SongControls.tsx` (compact toggle + ramp controls)
- Test: `packages/fretboard/src/hooks/useProgressionAudioPlayback.test.tsx`

- [ ] **Step 1: Write failing tests:** count-in emits one bar of metronome clicks before step 0 starts; tempo ramp increments BPM by `+5` after `N` loops and clamps at max BPM.
- [ ] **Step 2: Implement count-in scheduling, tempo ramp counter, and Song drawer controls.**
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 4: Commit & open PR:** `feat(practice): add 1-bar count-in and tempo ramp trainer`

---

### Task 14: Saved Custom Progressions Notebook (Both)

**Files:**
- Create: `packages/fretboard/src/store/savedProgressionsAtoms.ts` + `.test.ts`
- Modify: `src/components/SongControls/SongControls.tsx` (Save / Rename / Load / Delete actions wired alongside `PresetMenu`)

**Interfaces:**
- `SavedProgression = { id: string; name: string; rootNote: string; scaleName: string; bpm: number; steps: ProgressionStep[]; updatedAt: number }`
- Storage key: `fretflow:saved-progressions:v1` with safe `try/catch` JSON parsing and quota-error handling.

- [ ] **Step 1: Write failing tests:** save, rename, load, delete round-trip; corrupted JSON or throwing `localStorage.setItem` fails gracefully and leaves presets intact.
- [ ] **Step 2: Implement `savedProgressionsAtoms.ts` and UI controls in `SongControls`.**
- [ ] **Step 3: Run tests, `ui:tokens`, `lint`, `build`; update visual snapshots.**
- [ ] **Step 4: Commit & open PR:** `feat(song): add local saved progressions notebook`
