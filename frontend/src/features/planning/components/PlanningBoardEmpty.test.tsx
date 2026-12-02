import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { PlanningBoardEmpty } from "./PlanningBoardEmpty";

describe("PlanningBoardEmpty", () => {
  it("renders an accessible empty schedule state", () => {
    render(<PlanningBoardEmpty />);

    expect(screen.getByRole("status")).toHaveTextContent("No shifts scheduled");

    expect(
      screen.getByText("There are no scheduled shifts for this week."),
    ).toBeInTheDocument();
  });
});
