import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { PlanningBoardOffline } from "./PlanningBoardOffline";

describe("PlanningBoardOffline", () => {
  it("renders an accessible network waiting state", () => {
    render(<PlanningBoardOffline />);

    expect(screen.getByRole("status")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Waiting for network connection",
        level: 2,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "The schedule will load when the connection is available.",
      ),
    ).toBeInTheDocument();
  });
});
