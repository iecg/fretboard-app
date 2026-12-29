// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { renderWithAtoms } from "../../test-utils/renderWithAtoms";
import { ShortcutsModal } from "./ShortcutsModal";

describe("ShortcutsModal", () => {
  it("renders nothing when closed", () => {
    renderWithAtoms(<ShortcutsModal open={false} onOpenChange={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders grouped keyboard shortcuts when open with no axe violations", async () => {
    const onOpenChange = vi.fn();
    const { container } = renderWithAtoms(
      <ShortcutsModal open={true} onOpenChange={onOpenChange} />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Keyboard Shortcuts" })).toBeInTheDocument();
    expect(screen.getByText("Space")).toBeInTheDocument();
    expect(screen.getByText("?")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
