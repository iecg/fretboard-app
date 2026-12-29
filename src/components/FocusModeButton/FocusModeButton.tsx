import { useAtom } from "jotai";
import { Maximize2, Minimize2 } from "lucide-react";
import clsx from "clsx";
import { focusModeAtom } from "../../store/inspectorAtoms";
import { useTranslation } from "../../hooks/useTranslation";
import sharedStyles from "../shared/shared.module.css";
import styles from "./FocusModeButton.module.css";

export function FocusModeButton() {
  const { t } = useTranslation();
  const [focusMode, setFocusMode] = useAtom(focusModeAtom);

  const label = focusMode ? t("common.focusModeExit") : t("common.focusModeEnter");
  const title = focusMode ? t("common.focusModeExitTitle") : t("common.focusModeEnterTitle");

  return (
    <button
      type="button"
      data-testid="focus-mode-toggle"
      aria-pressed={focusMode}
      aria-label={label}
      title={title}
      onClick={() => setFocusMode((prev) => !prev)}
      className={clsx(
        sharedStyles["icon-button"],
        sharedStyles["icon-button--sm"],
        focusMode && styles.active,
      )}
    >
      {focusMode ? (
        <Minimize2 className="icon icon-active" />
      ) : (
        <Maximize2 className="icon" />
      )}
    </button>
  );
}
