import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense } from "react";
import { useAtomValue, useAtom, createStore, Provider } from "jotai";
import { Fretboard } from "@fretflow/fretboard/components/Fretboard/Fretboard";
import {
  resumeGuitarAudio,
  setGuitarAudioErrorHandler,
  setGuitarOutputWedgedHandler,
  setGuitarMutePreference,
  prefetchAudioModule,
} from "@fretflow/fretboard/core/lazyGuitarAudio";
import { isMutedAtom, audioErrorAtom, audioOutputWedgedAtom } from "@fretflow/fretboard/store/audioAtoms";
import { chordTypeAtom } from "@fretflow/fretboard/store/chordOverlayAtoms";
import { fretZoomAtom, stringRowPxOverrideAtom } from "@fretflow/fretboard/store/layoutAtoms";
import { scaleRowForZoomOut } from "@fretflow/fretboard/layout/responsive";

import useLayoutMode from "./hooks/useLayoutMode";
import { useResolvedTheme } from "@fretflow/fretboard/hooks/useResolvedTheme";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useMediaSession } from "./hooks/useMediaSession";
import { useTranslation } from "./hooks/useTranslation";
import { AppHeader } from "./components/AppHeader/AppHeader";
import { HeaderTransportCluster } from "./components/HeaderTransportCluster/HeaderTransportCluster";
import { TempoReadout } from "./components/HeaderTransportCluster/TempoReadout";
import { BrandMark } from "./components/BrandMark/BrandMark";
import { FretFlowWordmark } from "./components/FretFlowWordmark/FretFlowWordmark";
import { ProgressionSummarySlot } from "./components/ProgressionSummarySlot/ProgressionSummarySlot";
import { BoardLegend } from "./components/BoardLegend/BoardLegend";
import {
  focusModeAtom,
  showBoardLegendAtom,
  shortcutsModalOpenAtom,
} from "./store/inspectorAtoms";
import { FocusModeButton } from "./components/FocusModeButton/FocusModeButton";
import { ShortcutsModal } from "./components/ShortcutsModal/ShortcutsModal";
import { MainLayoutWrapper } from "./components/MainLayoutWrapper/MainLayoutWrapper";
import { MobileShell } from "./components/MobileShell/MobileShell";
import { MobileDock } from "./components/MobileShell/MobileDock";
import { ShellTransport } from "./components/MobileShell/ShellTransport";
import { MobileOverlayPanel } from "./components/MobileShell/MobileOverlayPanel";
import { MobileSongPanel } from "./components/MobileShell/MobileSongPanel";
import { AudioWarningBanner } from "./components/MobileShell/AudioWarningBanner";

import { ShareButton } from "./components/ShareButton/ShareButton";
import { useShareLinkHandler } from "./hooks/useShareLinkHandler";
import { SharedLinkBanner } from "./components/SharedLinkBanner/SharedLinkBanner";
import { usePWAInstall } from "./hooks/usePWAInstall";
import { InstallBanner } from "./components/InstallBanner/InstallBanner";
import { AppHeaderActions } from "./components/AppHeaderActions/AppHeaderActions";
import { TooltipProvider } from "./components/Tooltip/Tooltip";
import { ControlsPanelSkeleton } from "./components/LoadingSkeleton/LoadingSkeleton";
import { MotionConfig } from "motion/react";
import "./styles/App.css";

const SettingsOverlay = lazy(() => import("./components/SettingsOverlay/SettingsOverlay"));
const HelpModal = lazy(() =>
  import("./components/HelpModal/HelpModal").then((m) => ({ default: m.HelpModal }))
);
const Inspector = lazy(() =>
  import("./components/Inspector/Inspector").then((m) => ({ default: m.Inspector }))
);
const StatusBar = lazy(() =>
  import("./components/StatusBar/StatusBar").then((m) => ({ default: m.StatusBar }))
);


function AppContent() {
  const { t } = useTranslation();

  const chordType = useAtomValue(chordTypeAtom);
  // Sub-100 zoom on sheet shells = zoom OUT: rows (and with them the note
  // bubbles and the fret-width floor) shrink proportionally so more frets fit.
  const fretZoom = useAtomValue(fretZoomAtom);
  const stringRowPxOverride = useAtomValue(stringRowPxOverrideAtom);
  const isMuted = useAtomValue(isMutedAtom);
  const [audioError, setAudioError] = useAtom(audioErrorAtom);
  const [audioOutputWedged, setAudioOutputWedged] = useAtom(audioOutputWedgedAtom);
  const [showBoardLegend, setShowBoardLegend] = useAtom(showBoardLegendAtom);
  const focusMode = useAtomValue(focusModeAtom);
  const [shortcutsOpen, setShortcutsOpen] = useAtom(shortcutsModalOpenAtom);

  useShareLinkHandler();
  const { canInstall, install, dismiss } = usePWAInstall();

  const [showHelp, setShowHelp] = useState(false);
  const helpTriggerRef = useRef<HTMLButtonElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const layout = useLayoutMode();
  const effectiveStringRowPx = stringRowPxOverride > 0 ? stringRowPxOverride : layout.stringRowPx;
  const rowScale = effectiveStringRowPx / layout.stringRowPx;
  const theme = useResolvedTheme();
  useKeyboardShortcuts();
  useMediaSession();

  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    setGuitarMutePreference(isMuted);
  }, [isMuted]);

  useEffect(() => {
    setGuitarAudioErrorHandler((msg) => setAudioError(msg));
    return () => {
      setGuitarAudioErrorHandler(undefined);
    };
  }, [setAudioError]);

  // Safari "dead Web Audio output" wedge: a played note can reveal that the
  // context is running but no sound reaches the speakers (see
  // core/audioOutputHealth). It survives reload — only a full browser restart
  // recovers it — so we surface a guidance banner rather than fail silently.
  useEffect(() => {
    setGuitarOutputWedgedHandler(() => setAudioOutputWedged(true));
    return () => {
      setGuitarOutputWedgedHandler(undefined);
    };
  }, [setAudioOutputWedged]);

  // An output-device change (e.g. AirPods handing off phone → Mac) is a prime
  // trigger for the wedge. Probe after a settle delay; flag it if output is dead.
  useEffect(() => {
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const onDeviceChange = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        void import("@fretflow/fretboard/core/audioOutputHealth")
          .then(({ probeOutputHealth }) => probeOutputHealth())
          .then((health) => {
            if (health === "wedged") setAudioOutputWedged(true);
          })
          .catch(() => {});
      }, 600);
    };
    md.addEventListener("devicechange", onDeviceChange);
    return () => {
      clearTimeout(settleTimer);
      md.removeEventListener("devicechange", onDeviceChange);
    };
  }, [setAudioOutputWedged]);

  useEffect(() => {
    const prefetchAll = () => {
      prefetchAudioModule();
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(prefetchAll);
    } else {
      setTimeout(prefetchAll, 1000);
    }
  }, []);

  // Safari/iOS robustness: resume AudioContext on first interaction
  useEffect(() => {
    const removeGestureListeners = () => {
      window.removeEventListener("click", handleGesture);
      window.removeEventListener("touchstart", handleGesture);
    };

    const handleGesture = () => {
      void Promise.resolve(resumeGuitarAudio())
        .then(() => {
          removeGestureListeners();
        })
        .catch(() => {
          // Keep listeners installed so the next gesture can retry resume.
        });
    };
    window.addEventListener("click", handleGesture);
    window.addEventListener("touchstart", handleGesture);
    return () => {
      removeGestureListeners();
    };
  }, []);

  const headerNode = (
    <AppHeader
      brandTitle="FretFlow"
      brandWordmark={<FretFlowWordmark />}
      brandIcon={<BrandMark />}
      /* Sheet shell: the full transport lives in the sheet peek, so the header
         gap between brand and actions carries just the compact tempo chip. */
      transport={layout.useSheetShell ? <TempoReadout /> : <HeaderTransportCluster />}
      actions={
        <>
          {!layout.useSheetShell && <FocusModeButton />}
          <ShareButton />
          <AppHeaderActions
            variant={layout.useSheetShell ? "menu" : "buttons"}
            onShowHelp={() => setShowHelp(true)}
            helpTriggerRef={helpTriggerRef}
            settingsTriggerRef={settingsTriggerRef}
          />
        </>
      }
    />
  );

  const helpModalNode = (
    <Suspense fallback={null}>
      <HelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        triggerRef={helpTriggerRef}
      />
    </Suspense>
  );

  const settingsOverlayNode = (
    <Suspense fallback={null}>
      <SettingsOverlay triggerRef={settingsTriggerRef} />
    </Suspense>
  );

  const bannersNode = (
    <>
      <SharedLinkBanner />
      <InstallBanner canInstall={canInstall} onInstall={install} onDismiss={dismiss} />
    </>
  );

  return (
  <TooltipProvider>
  <>
    {/* Portrait-lock overlay lives inside MobileShell — the only shell that
        renders at the ≤ 767px mobile tier its show media query targets. */}
    {layout.useSheetShell ? (
      <>
        <MobileShell
          layoutTier={layout.tier}
          layoutVariant={layout.variant}
          banners={
            <>
              {bannersNode}
              <AudioWarningBanner />
            </>
          }
          header={headerNode}
          transport={<ShellTransport />}
          track={<ProgressionSummarySlot />}
          panel={
            <>
              <MobileOverlayPanel />
              <MobileSongPanel />
            </>
          }
          dock={<MobileDock />}
        >
          <Fretboard
            stringRowPx={scaleRowForZoomOut(effectiveStringRowPx, fretZoom)}
            rowScale={rowScale}
          />
          <BoardLegend
            visible={showBoardLegend}
            onToggle={() => setShowBoardLegend((v) => !v)}
          />
        </MobileShell>
        {helpModalNode}
        {settingsOverlayNode}
      </>
    ) : (
      <>
        {bannersNode}
        <MainLayoutWrapper
        layoutTier={layout.tier}
        layoutVariant={layout.variant}
        isChordActive={!!chordType}
        showSummary={layout.showSummary}
        showControlsPanel={layout.showControlsPanel && !focusMode}
        showStatusBar={layout.showStatusBar}
        focusMode={focusMode}
        header={headerNode}
        summary={
          <ProgressionSummarySlot />
        }
        statusBar={
          <Suspense fallback={null}>
            <StatusBar />
          </Suspense>
        }
        helpModal={helpModalNode}
        controlsPanel={
          <Suspense fallback={<ControlsPanelSkeleton mode={layout.panelMode} />}>
            <Inspector />
          </Suspense>
        }
        settingsOverlay={settingsOverlayNode}
      >
        <Fretboard
          stringRowPx={effectiveStringRowPx}
          rowScale={rowScale}
        />
        <BoardLegend
          visible={showBoardLegend}
          onToggle={() => setShowBoardLegend((v) => !v)}
        />
      </MainLayoutWrapper>
      </>
    )}
    {audioError && (
      <div role="alert" className="audio-error-banner">
        <span className="audio-error-message">{audioError}</span>
        <button
          type="button"
          className="audio-error-dismiss"
          onClick={() => setAudioError(null)}
          aria-label={t("common.dismiss")}
        >
          {t("common.dismiss")}
        </button>
      </div>
    )}
    {audioOutputWedged && (
      <div role="alert" className="audio-error-banner">
        <span className="audio-error-message">{t("common.audioOutputWedged")}</span>
        <button
          type="button"
          className="audio-error-dismiss"
          onClick={() => setAudioOutputWedged(false)}
          aria-label={t("common.dismiss")}
        >
          {t("common.dismiss")}
        </button>
      </div>
    )}
    <ShortcutsModal open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
  </>
  </TooltipProvider>
  );
}

// Use isolated Jotai store per mount for stability and test isolation.
function App() {
  const [store] = useState(() => createStore());
  return (
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <AppContent />
      </MotionConfig>
    </Provider>
  );
}

export default App;
