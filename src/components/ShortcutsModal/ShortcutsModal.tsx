import { X } from "lucide-react";
import clsx from "clsx";
import { AdaptiveModal } from "../shared/AdaptiveModal";
import sharedStyles from "../shared/shared.module.css";
import styles from "./ShortcutsModal.module.css";

interface ShortcutGroup {
  title: string;
  items: ReadonlyArray<{ keys: string; action: string }>;
}

const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  {
    title: "Playback",
    items: [
      { keys: "Space", action: "Play / Stop" },
      { keys: ".", action: "Stop playback" },
      { keys: "L / R", action: "Toggle loop" },
      { keys: "M", action: "Toggle mute" },
      { keys: "A", action: "Audition selected chord" },
      { keys: "↑ / ↓", action: "Tempo ±5 BPM" },
    ],
  },
  {
    title: "Tracks",
    items: [
      { keys: "1", action: "Toggle chords" },
      { keys: "2", action: "Toggle bassline" },
      { keys: "3", action: "Toggle drums" },
      { keys: "4", action: "Toggle metronome" },
    ],
  },
  {
    title: "Navigation",
    items: [
      { keys: "← / →", action: "Previous / Next chord" },
      { keys: "Alt + ↑ / ↓", action: "Reorder active chord" },
      { keys: "T", action: "Switch Overlay / Song tab" },
    ],
  },
  {
    title: "View & Help",
    items: [
      { keys: "S", action: "Toggle scale overlay" },
      { keys: "C", action: "Toggle chord overlay" },
      { keys: "?", action: "Show / hide shortcuts" },
    ],
  },
];

export interface ShortcutsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Keyboard shortcuts cheatsheet modal opened via `?`. Uses AdaptiveModal so
 * it adopts the desktop dialog chrome and mobile sheet chrome consistently.
 */
export function ShortcutsModal({ open, onOpenChange }: ShortcutsModalProps) {
  return (
    <AdaptiveModal
      presentation="dialog"
      open={open}
      onOpenChange={onOpenChange}
      label="Keyboard shortcuts"
    >
      <div className={styles.header}>
        <h2 className={styles.title}>Keyboard Shortcuts</h2>
        <button
          type="button"
          className={clsx(sharedStyles["icon-button"], sharedStyles["icon-button--sm"])}
          aria-label="Close keyboard shortcuts"
          onClick={() => onOpenChange(false)}
        >
          <X className="icon" aria-hidden="true" />
        </button>
      </div>
      <div className={styles.body}>
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title} className={styles.group}>
            <h3 className={styles.groupTitle}>{group.title}</h3>
            <ul className={styles.list}>
              {group.items.map((item) => (
                <li key={item.keys} className={styles.row}>
                  <span>{item.action}</span>
                  <kbd className={styles.kbd}>{item.keys}</kbd>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AdaptiveModal>
  );
}
