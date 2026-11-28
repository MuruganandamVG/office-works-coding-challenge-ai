import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("frontend scaffold", () => {
  it("renders a test harness", () => {
    const view = render(<p>Hello</p>);
    expect(view.getByText("Hello")).toBeTruthy();
  });
});
