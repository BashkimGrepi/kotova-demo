import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

function TestComponent() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount((value) => value + 1)}>
      Count: {count}
    </button>
  );
}

describe("Frontend test environment", () => {
  it("renders a React component", () => {
    render(<TestComponent />);

    expect(
      screen.getByRole("button", { name: "Count: 0" }),
    ).toBeInTheDocument();
  });

  it("handles user interaction", async () => {
    const user = userEvent.setup();

    render(<TestComponent />);

    await user.click(screen.getByRole("button", { name: "Count: 0" }));

    expect(
      screen.getByRole("button", { name: "Count: 1" }),
    ).toBeInTheDocument();
  });
});
