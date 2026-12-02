import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { OperationFeedbackBanner } from "./OperationFeedbackBanner";

describe("OperationFeedbackBanner", () => {
  it("renders a success notification with status role", () => {
    render(
      <OperationFeedbackBanner
        feedback={{
          type: "success",
          message: "12 assignments successfully saved.",
        }}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "12 assignments successfully saved.",
    );
  });

  it.each(["warning", "error"] as const)(
    "renders a %s notification with alert role",
    (type) => {
      render(
        <OperationFeedbackBanner
          feedback={{
            type,
            message: "The operation could not be confirmed.",
          }}
          onDismiss={vi.fn()}
        />,
      );

      expect(screen.getByRole("alert")).toHaveTextContent(
        "The operation could not be confirmed.",
      );
    },
  );

  it("renders an accessible dismiss button", () => {
    render(
      <OperationFeedbackBanner
        feedback={{
          type: "success",
          message: "Operation completed.",
        }}
        onDismiss={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "Dismiss notification",
      }),
    ).toBeEnabled();
  });

  it("calls onDismiss when the dismiss button is clicked", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <OperationFeedbackBanner
        feedback={{
          type: "success",
          message: "Operation completed.",
        }}
        onDismiss={onDismiss}
      />,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Dismiss notification",
      }),
    );

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("supports dismissing the notification with the keyboard", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <OperationFeedbackBanner
        feedback={{
          type: "warning",
          message: "Review the current schedule.",
        }}
        onDismiss={onDismiss}
      />,
    );

    await user.tab();

    expect(
      screen.getByRole("button", {
        name: "Dismiss notification",
      }),
    ).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
