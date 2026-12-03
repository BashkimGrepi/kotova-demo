import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { StalePreviewBanner } from "./StalePreviewBanner";

describe("StalePreviewBanner", () => {
  it("renders an accessible stale preview warning", () => {
    render(<StalePreviewBanner onDismiss={vi.fn()} disabled={false} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Optimization preview expired",
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Discard the previous result before running optimization again.",
    );
  });

  it("enables the dismiss button when dismissal is allowed", () => {
    render(<StalePreviewBanner onDismiss={vi.fn()} disabled={false} />);

    expect(screen.getByRole("button", { name: "Dismiss" })).toBeEnabled();
  });

  it("calls onDismiss when the dismiss button is clicked", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(<StalePreviewBanner onDismiss={onDismiss} disabled={false} />);

    await user.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("disables dismissal when the component is disabled", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(<StalePreviewBanner onDismiss={onDismiss} disabled={true} />);

    const button = screen.getByRole("button", {
      name: "Dismiss",
    });

    expect(button).toBeDisabled();

    await user.click(button);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("updates the button state when disabled changes", () => {
    const onDismiss = vi.fn();

    const { rerender } = render(
      <StalePreviewBanner onDismiss={onDismiss} disabled={true} />,
    );

    expect(screen.getByRole("button", { name: "Dismiss" })).toBeDisabled();

    rerender(<StalePreviewBanner onDismiss={onDismiss} disabled={false} />);

    expect(screen.getByRole("button", { name: "Dismiss" })).toBeEnabled();
  });
});
