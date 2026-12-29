// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MobilePanel } from "./MobilePanel";

describe("MobilePanel swipe-to-dismiss", () => {
  it("calls onClose when the header is dragged downward >= 80px", () => {
    const onClose = vi.fn();
    render(
      <MobilePanel
        panelId="overlay"
        open={true}
        onClose={onClose}
        title="Overlay"
        closeLabel="Close overlay panel"
      >
        <div>Body content</div>
      </MobilePanel>,
    );
    const header = screen.getByTestId("overlay-panel-header");
    fireEvent.pointerDown(header, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(header, { clientY: 190, pointerId: 1 });
    fireEvent.pointerUp(header, { clientY: 190, pointerId: 1 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose for a short drag (< 80px)", () => {
    const onClose = vi.fn();
    render(
      <MobilePanel
        panelId="overlay"
        open={true}
        onClose={onClose}
        title="Overlay"
        closeLabel="Close overlay panel"
      >
        <div>Body content</div>
      </MobilePanel>,
    );
    const header = screen.getByTestId("overlay-panel-header");
    fireEvent.pointerDown(header, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(header, { clientY: 140, pointerId: 1 });
    fireEvent.pointerUp(header, { clientY: 140, pointerId: 1 });
    expect(onClose).not.toHaveBeenCalled();
  });
});
