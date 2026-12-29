// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import {
  resumeGuitarAudio,
  setGuitarMutePreference,
} from "@fretflow/fretboard/core/lazyGuitarAudio";
import { get3NPSCoordinates, STANDARD_TUNING } from "@fretflow/core";
import { k } from "./test-utils/storage";

// Mock child components to isolate App-level wiring (state -> rendered tree).
vi.mock("@fretflow/fretboard/components/Fretboard/Fretboard", async () => {
  const { useAtomValue } = await import("jotai");
  const { rootNoteAtom, colorNotesAtom } = await import(
    "@fretflow/fretboard/store/scaleAtoms"
  );
  const { shapeDataAtom } = await import("@fretflow/fretboard/store/shapeAtoms");
  return {
    Fretboard: ({ stringRowPx }: { stringRowPx?: number }) => {
      const rootNote = useAtomValue(rootNoteAtom);
      const { highlightNotes } = useAtomValue(shapeDataAtom);
      const colorNotes = useAtomValue(colorNotesAtom);
      return (
        <div
          data-testid="fretboard"
          data-string-row-px={String(stringRowPx ?? "")}
          data-color-notes={colorNotes.join(",")}
        >
          Fretboard: {rootNote} - {highlightNotes.length} notes - row {stringRowPx}
        </div>
      );
    },
  };
});

// FingeringPatternControls is rendered in the Overlay tab. Mock it so the
// component-under-test exposes a root-note setter the suite can fire.
vi.mock("./components/FingeringPatternControls/FingeringPatternControls", async () => {
  const { useAtomValue, useSetAtom } = await import("jotai");
  const { rootNoteAtom } = await import("@fretflow/fretboard/store/scaleAtoms");
  const { setRootNoteAtom } = await import("@fretflow/fretboard/store/actions");
  return {
    FingeringPatternControls: () => {
      const rootNote = useAtomValue(rootNoteAtom);
      const setRootNote = useSetAtom(setRootNoteAtom);
      return (
        <>
          <div data-testid="fingering-controls">Fingering Controls</div>
          {/* Test-only root-note setter for assertions below */}
          <button data-testid="set-root-note" onClick={() => setRootNote("G")}>
            Set Root: {rootNote}
          </button>
        </>
      );
    },
  };
});

vi.mock("@fretflow/fretboard/core/lazyGuitarAudio", () => ({
  setGuitarMutePreference: vi.fn(),
  setGuitarAudioErrorHandler: vi.fn(),
  setGuitarOutputWedgedHandler: vi.fn(),
  resumeGuitarAudio: vi.fn(),
  playGuitarNote: vi.fn(),
  prefetchAudioModule: vi.fn(),
}));

// Spy: did the idle callback trigger a progression engine import?
const progressionEnginePrefetch = vi.hoisted(() => ({ called: false }));
vi.mock("@fretflow/fretboard/progressions/audio/progressionAudioEngine", async (importOriginal) => {
  progressionEnginePrefetch.called = true;
  const actual = await importOriginal();
  return actual as object;
});

const mockResumeGuitarAudio = vi.mocked(resumeGuitarAudio);

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: height });
};

// Inspector tab bodies (Radix Tabs) only mount when active; tests that exercise
// Overlay/Song tab controls must select the tab first.
// v2.0 IA: Scale and Chord groups both live in the "Overlay" tab (renamed from
// "View" in Plan F to better reflect that it controls fretboard overlays).
const selectInspectorTab = async (name: "Overlay" | "Song") => {
  await userEvent.click(await screen.findByRole("tab", { name }));
};

describe("App", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    setViewport(1920, 1200);
  });
  afterEach(() => localStorage.clear());

  it("renders the progression track synchronously on first paint without waiting for Suspense", () => {
    // No async, no waitFor — the track must be in the DOM immediately.
    render(<App />);
    expect(screen.getByRole("group", { name: "Progression track" })).toBeDefined();
  });

  it("prefetches the progression audio engine during idle time on mount", async () => {
    vi.useFakeTimers();
    progressionEnginePrefetch.called = false;

    render(<App />);

    // jsdom does not implement requestIdleCallback; the fallback setTimeout
    // fires after 1000 ms. Advance past it.
    await vi.advanceTimersByTimeAsync(1100);

    expect(progressionEnginePrefetch.called).toBe(true);
    vi.useRealTimers();
  });

  describe("initial mount", () => {
    it("renders with default state and a working fretboard", () => {
      render(<App />);
      expect(screen.getByTestId("fretboard")).toHaveTextContent("Fretboard: C");
    });

    it("loads persisted root and scale from localStorage", async () => {
      localStorage.setItem(k("rootNote"), "G");
      localStorage.setItem(k("scaleName.v2"), "minor");
      render(<App />);
      // The fretboard mock reflects rootNote directly; no tab selection needed.
      expect(await screen.findByTestId("fretboard")).toHaveTextContent("Fretboard: G");
    });

    it("seeds isMuted in storage and forwards initial mute state to synth", () => {
      localStorage.setItem(k("isMuted"), "true");
      render(<App />);
      expect(setGuitarMutePreference).toHaveBeenCalledWith(true);
      expect(localStorage.getItem(k("isMuted"))).toBe("true");
    });
  });

  describe("root note changes (Circle of Fifths -> Fretboard)", () => {
    it("propagates a new root note to the fretboard", async () => {
      render(<App />);
      await selectInspectorTab("Overlay");
      fireEvent.click(await screen.findByTestId("set-root-note"));
      await waitFor(() => {
        expect(screen.getByTestId("fretboard")).toHaveTextContent("Fretboard: G");
        expect(localStorage.getItem(k("rootNote"))).toBe("G");
      });
    });

    it("transposes the active step's manualRoot when the scale root changes", async () => {
      // Seed a single-step progression with manualRoot=C; changing the scale
      // root to G must transpose manualRoot to G via the root-change listener.
      const steps = [
        { id: "x", degree: "I", duration: { value: 1, unit: "bar" }, qualityOverride: "M", manualRoot: "C" },
      ];
      localStorage.setItem(k("progressionSteps.v2"), JSON.stringify(steps));
      render(<App />);
      await selectInspectorTab("Overlay");
      fireEvent.click(await screen.findByTestId("set-root-note"));
      await waitFor(() => {
        const persisted = JSON.parse(localStorage.getItem(k("progressionSteps.v2")) ?? "[]") as Array<{ manualRoot: string }>;
        expect(persisted[0]?.manualRoot).toBe("G");
      });
    });

    it("a diatonic step's chord re-resolves through the new scale root without becoming manual", async () => {
      // A step with manualRoot=null stays diatonic; changing the scale root
      // re-resolves its chord through getDiatonicChord (no manualRoot write).
      const steps = [
        { id: "x", degree: "I", duration: { value: 1, unit: "bar" }, qualityOverride: null, manualRoot: null },
      ];
      localStorage.setItem(k("progressionSteps.v2"), JSON.stringify(steps));
      render(<App />);
      await selectInspectorTab("Overlay");
      fireEvent.click(await screen.findByTestId("set-root-note"));
      await waitFor(() => {
        expect(localStorage.getItem(k("rootNote"))).toBe("G");
        const persisted = JSON.parse(localStorage.getItem(k("progressionSteps.v2")) ?? "[]") as Array<{ manualRoot: string | null }>;
        expect(persisted[0]?.manualRoot).toBeNull();
      });
    });
  });

  describe("audio + theme interactions", () => {
    it("toggles mute via header button and forwards to synth", async () => {
      render(<App />);
      const muteBtn = screen.getByLabelText("Mute audio");
      fireEvent.click(muteBtn);
      await waitFor(() => {
        expect(localStorage.getItem(k("isMuted"))).toBe("true");
        expect(setGuitarMutePreference).toHaveBeenCalled();
      });
    });

    it("changes theme via settings overlay", async () => {
      render(<App />);
      fireEvent.click(screen.getByLabelText("Open settings"));
      await screen.findByText("Settings");
      const settingsDialog = screen.getByRole("dialog");
      fireEvent.click(within(settingsDialog).getByRole("button", { name: /^light$/i }));
      await waitFor(() => {
        expect(document.documentElement.getAttribute("data-theme")).toBe("modern-light");
      });
    });

    it("keeps the global gesture listeners installed until resume succeeds", async () => {
      mockResumeGuitarAudio.mockResolvedValue();

      render(<App />);

      fireEvent.click(window);
      await waitFor(() => {
        expect(mockResumeGuitarAudio).toHaveBeenCalledTimes(1);
      });

      // After first success, listeners should be removed.
      fireEvent.click(window);
      expect(mockResumeGuitarAudio).toHaveBeenCalledTimes(1);
    });

    it("keeps the global gesture listeners installed when resume fails", async () => {
      mockResumeGuitarAudio
        .mockRejectedValueOnce(new Error("resume failed"))
        .mockResolvedValueOnce(undefined);

      render(<App />);

      fireEvent.click(window);
      await waitFor(() => {
        expect(mockResumeGuitarAudio).toHaveBeenCalledTimes(1);
      });

      fireEvent.click(window);
      await waitFor(() => {
        expect(mockResumeGuitarAudio).toHaveBeenCalledTimes(2);
      });

      fireEvent.click(window);
      expect(mockResumeGuitarAudio).toHaveBeenCalledTimes(2);
    });
  });

  describe("chord overlay (quality override)", () => {
    it("clicking a Chord quality option in the Song tab writes through to the active progression step", async () => {
      const user = userEvent.setup();
      const steps = [
        { id: "x", degree: "I", duration: { value: 1, unit: "bar" }, qualityOverride: null, manualRoot: null },
      ];
      localStorage.setItem(k("progressionSteps.v2"), JSON.stringify(steps));
      render(<App />);
      // v2.0: Quality override is set in the Song tab's editor pane via a
      // LabeledSelect combobox (label="Quality"). Click the step to ensure the
      // editor pane is open, then select "min" from the combobox.
      await selectInspectorTab("Song");
      // Click step 1 to activate the editor pane.
      const stepBtn = await screen.findByRole("button", { name: /step 1/i });
      await user.click(stepBtn);
      // The Quality combobox is labeled "Quality" (t("controls.quality")).
      const qualityCombobox = await screen.findByRole("combobox", { name: /quality/i });
      await user.click(qualityCombobox);
      // Select "min" (Minor Triad) from the dropdown.
      const minOption = await screen.findByRole("option", { name: /^min$/i });
      await user.click(minOption);
      await waitFor(() => {
        const persisted = JSON.parse(localStorage.getItem(k("progressionSteps.v2")) ?? "[]") as Array<{ qualityOverride: string | null }>;
        expect(persisted[0]?.qualityOverride).toBe("m");
      });
    });
  });

  describe("accidental mode is session-only", () => {
    it("never writes preferFlats or accidentalMode to localStorage", async () => {
      render(<App />);
      fireEvent.click(screen.getByLabelText("Open settings"));
      await screen.findByText("Accidentals");
      fireEvent.click(screen.getByRole("button", { name: "♭" }));
      expect(localStorage.getItem("preferFlats")).toBeNull();
      expect(localStorage.getItem("accidentalMode")).toBeNull();
    });
  });

  describe("scale-derived state reaches the fretboard", () => {
    it.each([
      ["minor blues", "F#"],
      ["major blues", "D#"],
    ])("%s scale passes blue note %s to the fretboard", (scaleName, blueNote) => {
      localStorage.setItem(k("rootNote"), "C");
      localStorage.setItem(k("scaleName.v2"), scaleName);
      render(<App />);
      expect(screen.getByTestId("fretboard")).toHaveAttribute("data-color-notes", blueNote);
    });

    it("uses 3NPS coordinates when a position is selected", () => {
      localStorage.setItem(k("rootNote"), "C");
      localStorage.setItem(k("scaleName.v2"), "major");
      localStorage.setItem(k("fingeringPattern"), "3nps");
      localStorage.setItem(k("npsPosition"), "2");
      render(<App />);
      const expectedCount = get3NPSCoordinates("C", "major", STANDARD_TUNING, 24, 2).coordinates.length;
      expect(screen.getByTestId("fretboard")).toHaveTextContent(`Fretboard: C - ${expectedCount} notes`);
    });
  });

  describe("viewport resize updates layout attributes", () => {
    it("transitions desktop -> tablet on resize", async () => {
      setViewport(1920, 1080);
      render(<App />);
      setViewport(768, 1024);
      fireEvent(window, new Event("resize"));
      // At 768×1024 (tablet-split), useSheetShell=true → MobileShell renders.
      await waitFor(() => {
        const mobileShell = document.querySelector("[data-testid='mobile-shell']");
        expect(mobileShell?.getAttribute("data-layout-tier")).toBe("tablet");
      });
    });
  });

  describe("chord overlay hidden reset on identity change", () => {
    function setupHiddenPracticeBar() {
      // Dominant 7th over C Major has Bb outside the scale, so the practice bar renders.
      localStorage.setItem(k("rootNote"), "C");
      localStorage.setItem(k("scaleName.v2"), "major");
      const steps = [
        { id: "x", degree: "I", duration: { value: 1, unit: "bar" }, qualityOverride: "7", manualRoot: "C" },
      ];
      localStorage.setItem(k("progressionSteps.v2"), JSON.stringify(steps));
      localStorage.setItem(k("practiceLens"), "tones");
      localStorage.setItem(k("chordOverlayHidden"), "true");
    }

    it("preserves overlay visibility when rootNote changes via Circle of Fifths (sticky)", async () => {
      setupHiddenPracticeBar();
      render(<App />);
      // Confirm hidden persists on mount
      await waitFor(() => {
        expect(localStorage.getItem(k("chordOverlayHidden"))).toBe("true");
      });
      // Root note change no longer resets chordOverlayHidden — user preference is sticky.
      await userEvent.click(await screen.findByRole("tab", { name: "Overlay" }));
      fireEvent.click(await screen.findByTestId("set-root-note"));
      await waitFor(() => {
        expect(localStorage.getItem(k("chordOverlayHidden"))).toBe("true");
      });
    });

    it("does NOT reset overlay visibility on initial mount when persisted hidden=true", async () => {
      setupHiddenPracticeBar();
      render(<App />);
      await waitFor(() => {
        expect(localStorage.getItem(k("chordOverlayHidden"))).toBe("true");
      });
    });
  });

  it("toggles focus mode via header button and F shortcut on desktop", async () => {
    setViewport(1440, 900);
    render(<App />);
    const container = screen.getByTestId("app-container");
    const toggle = screen.getByTestId("focus-mode-toggle");

    // Inspector is initially shown.
    expect(await screen.findByRole("tab", { name: "Overlay" })).toBeInTheDocument();
    expect(container).not.toHaveAttribute("data-focus-mode");

    // Click button to enter focus mode -> Inspector hidden.
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(container).toHaveAttribute("data-focus-mode", "true");
    expect(screen.queryByRole("tab", { name: "Overlay" })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Progression track" })).toBeInTheDocument();

    // Press F to exit focus mode -> Inspector restored.
    fireEvent.keyDown(window, { key: "f" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(container).not.toHaveAttribute("data-focus-mode");
    expect(await screen.findByRole("tab", { name: "Overlay" })).toBeInTheDocument();
  });
});

describe("Responsive string row sizes", () => {
  beforeEach(() => localStorage.clear());

  it.each([
    // Sheet-shell rows (mobile + tablet-split) are height-derived between the
    // header/track and the dock, capped at 64 — see responsive.test.ts.
    [390, 844, "64"],
    [768, 1024, "64"],
    [1440, 900, "42"],
  ])("viewport %ix%i uses string row size %s", (w, h, expected) => {
    setViewport(w, h);
    render(<App />);
    expect(screen.getByTestId("fretboard")).toHaveAttribute("data-string-row-px", expected);
  });
});
