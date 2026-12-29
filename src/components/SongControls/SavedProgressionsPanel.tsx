import { useState, type FormEvent } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import clsx from "clsx";
import { BookmarkPlus, Check, Pencil, Trash2, X } from "lucide-react";
import {
  deleteSavedProgressionAtom,
  loadSavedProgressionAtom,
  renameSavedProgressionAtom,
  saveCurrentProgressionAtom,
  savedProgressionsAtom,
  savedProgressionsErrorAtom,
} from "@fretflow/fretboard/store/savedProgressionsAtoms";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./SavedProgressionsPanel.module.css";

interface SavedProgressionsPanelProps {
  disabled?: boolean;
}

/**
 * Compact notebook UI mounted inside the Song tab's Preset card:
 * lets players save, load, rename, and delete custom progressions in localStorage.
 */
export function SavedProgressionsPanel({ disabled = false }: SavedProgressionsPanelProps) {
  const { t } = useTranslation();
  const saved = useAtomValue(savedProgressionsAtom);
  const error = useAtomValue(savedProgressionsErrorAtom);
  const saveCurrent = useSetAtom(saveCurrentProgressionAtom);
  const renameSaved = useSetAtom(renameSavedProgressionAtom);
  const deleteSaved = useSetAtom(deleteSavedProgressionAtom);
  const loadSaved = useSetAtom(loadSavedProgressionAtom);

  const [isSaving, setIsSaving] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleSaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    const created = saveCurrent(draftName);
    if (created) {
      setDraftName("");
      setIsSaving(false);
    }
  };

  const handleRenameSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    renameSaved({ id: editingId, name: editingName });
    setEditingId(null);
    setEditingName("");
  };

  return (
    <div className={styles.root} data-testid="saved-progressions-panel">
      <div className={styles.header}>
        {!isSaving ? (
          <button
            type="button"
            className={styles.saveTrigger}
            disabled={disabled}
            onClick={() => setIsSaving(true)}
            data-testid="save-progression-open"
          >
            <BookmarkPlus size={14} aria-hidden="true" />
            <span>{t("savedProgressions.saveCurrent")}</span>
          </button>
        ) : (
          <form className={styles.inlineForm} onSubmit={handleSaveSubmit}>
            <input
              type="text"
              className={styles.input}
              placeholder={t("savedProgressions.namePlaceholder")}
              aria-label={t("savedProgressions.nameLabel")}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              data-testid="save-progression-input"
              maxLength={60}
            />
            <button
              type="submit"
              className={styles.iconBtn}
              aria-label={t("savedProgressions.confirmSave")}
              disabled={!draftName.trim()}
              data-testid="save-progression-confirm"
            >
              <Check size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              aria-label={t("savedProgressions.cancelSave")}
              onClick={() => {
                setIsSaving(false);
                setDraftName("");
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </form>
        )}
      </div>

      {error && (
        <p className={styles.error} role="alert" data-testid="saved-progressions-error">
          {error}
        </p>
      )}

      {saved.length > 0 && (
        <ul className={styles.list} aria-label={t("savedProgressions.listLabel")}>
          {saved.map((item) => (
            <li key={item.id} className={styles.item} data-testid={`saved-item-${item.id}`}>
              {editingId === item.id ? (
                <form className={styles.inlineForm} onSubmit={handleRenameSubmit}>
                  <input
                    type="text"
                    className={styles.input}
                    aria-label={t("savedProgressions.renameLabel")}
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    data-testid="rename-progression-input"
                    maxLength={60}
                  />
                  <button
                    type="submit"
                    className={styles.iconBtn}
                    aria-label={t("savedProgressions.confirmRename")}
                    disabled={!editingName.trim()}
                  >
                    <Check size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    aria-label={t("savedProgressions.cancelRename")}
                    onClick={() => {
                      setEditingId(null);
                      setEditingName("");
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.loadBtn}
                    disabled={disabled}
                    onClick={() => loadSaved(item.id)}
                    title={`${t("savedProgressions.loadItemPrefix")} ${item.name} (${item.rootNote} · ${item.bpm} BPM)`}
                  >
                    <span className={styles.itemName}>{item.name}</span>
                    <span className={styles.itemMeta}>
                      {item.rootNote} · {item.bpm} BPM
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    disabled={disabled}
                    aria-label={`${t("savedProgressions.renameItemPrefix")} ${item.name}`}
                    onClick={() => {
                      setEditingId(item.id);
                      setEditingName(item.name);
                    }}
                  >
                    <Pencil size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={clsx(styles.iconBtn, styles.iconBtnDanger)}
                    disabled={disabled}
                    aria-label={`${t("savedProgressions.deleteItemPrefix")} ${item.name}`}
                    onClick={() => deleteSaved(item.id)}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
