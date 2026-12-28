import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { renderWithAtoms } from "../../test-utils/renderWithAtoms";
import { BoardLegend } from "./BoardLegend";

describe("BoardLegend", () => {
  it("renders collapsed toggle by default with aria-expanded=false", () => {
    renderWithAtoms(<BoardLegend visible={false} onToggle={() => {}} />);
    const toggle = screen.getByTestId("board-legend-toggle");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("region", { name: /note role legend/i })).not.toBeInTheDocument();
  });

  it("calls onToggle when the toggle button is clicked", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    renderWithAtoms(<BoardLegend visible={false} onToggle={onToggle} />);
    await user.click(screen.getByTestId("board-legend-toggle"));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("shows all note-role legend items when expanded", () => {
    renderWithAtoms(<BoardLegend visible={true} onToggle={() => {}} />);
    const toggle = screen.getByTestId("board-legend-toggle");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: /note role legend/i });
    expect(region).toBeInTheDocument();
    expect(screen.getByText("Root")).toBeInTheDocument();
    expect(screen.getByText("Guide")).toBeInTheDocument();
    expect(screen.getByText("Chord")).toBeInTheDocument();
    expect(screen.getByText("Scale")).toBeInTheDocument();
    expect(screen.getByText("Chromatic")).toBeInTheDocument();
    expect(screen.getByText("Next")).toBeInTheDocument();
  });

  it("has no accessibility violations when expanded", async () => {
    const { container } = renderWithAtoms(
      <BoardLegend visible={true} onToggle={() => {}} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
