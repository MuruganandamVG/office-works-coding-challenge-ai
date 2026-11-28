import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../src/api/client.js";
import { EnquiryForm } from "../src/components/EnquiryForm.js";

vi.mock("../src/api/client.js", () => ({
  apiClient: {
    submitEnquiry: vi.fn()
  }
}));

describe("EnquiryForm", () => {
  beforeEach(() => {
    vi.mocked(apiClient.submitEnquiry).mockReset().mockResolvedValue({ ok: true });
  });

  it("shows field validation errors and does not submit invalid values", async () => {
    const user = userEvent.setup();
    render(<EnquiryForm productId="7" />);

    await user.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect(screen.getByText("Enter your name (up to 100 characters).")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter a message (up to 1000 characters).")).toBeInTheDocument();
    expect(apiClient.submitEnquiry).not.toHaveBeenCalled();
  });

  it("validates optional phone formatting when a phone is supplied", async () => {
    const user = userEvent.setup();
    render(<EnquiryForm productId="7" />);

    await user.type(screen.getByLabelText("Name"), "A Customer");
    await user.type(screen.getByLabelText("Email"), "customer@example.test");
    await user.type(screen.getByLabelText("Phone (optional)"), "555-ABCD");
    await user.type(screen.getByLabelText("Message"), "Please contact me.");
    await user.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect(screen.getByText(/Phone must be 6–20 characters/)).toBeInTheDocument();
    expect(apiClient.submitEnquiry).not.toHaveBeenCalled();
  });

  it("submits valid product enquiry details and confirms success", async () => {
    const user = userEvent.setup();
    render(<EnquiryForm productId="7" />);

    await user.type(screen.getByLabelText("Name"), "  A Customer  ");
    await user.type(screen.getByLabelText("Email"), " customer@example.test ");
    await user.type(screen.getByLabelText("Message"), "  I would like more details.  ");
    await user.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect(await screen.findByRole("heading", { name: "Thank you for your enquiry." }))
      .toBeInTheDocument();
    expect(apiClient.submitEnquiry).toHaveBeenCalledWith({
      productId: "7",
      name: "A Customer",
      email: "customer@example.test",
      message: "I would like more details.",
      website: ""
    });
  });

  it("disables submit while the enquiry request is pending", async () => {
    const user = userEvent.setup();
    let resolveRequest: ((value: { ok: true }) => void) | undefined;
    vi.mocked(apiClient.submitEnquiry).mockReturnValue(new Promise((resolve) => {
      resolveRequest = resolve;
    }));
    render(<EnquiryForm productId="7" />);

    await user.type(screen.getByLabelText("Name"), "A Customer");
    await user.type(screen.getByLabelText("Email"), "customer@example.test");
    await user.type(screen.getByLabelText("Message"), "Please contact me.");
    await user.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect(await screen.findByRole("button", { name: "Sending…" })).toBeDisabled();
    await act(async () => {
      resolveRequest?.({ ok: true });
    });
    expect(await screen.findByRole("heading", { name: "Thank you for your enquiry." }))
      .toBeInTheDocument();
  });

  it("shows a retryable error when sending fails", async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.submitEnquiry)
      .mockRejectedValueOnce(new Error("Email service unavailable"))
      .mockResolvedValueOnce({ ok: true });
    render(<EnquiryForm productId="7" />);

    await user.type(screen.getByLabelText("Name"), "A Customer");
    await user.type(screen.getByLabelText("Email"), "customer@example.test");
    await user.type(screen.getByLabelText("Message"), "Please contact me.");
    await user.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email service unavailable");
    await user.click(screen.getByRole("button", { name: "Send enquiry" }));
    expect(await screen.findByRole("heading", { name: "Thank you for your enquiry." }))
      .toBeInTheDocument();
    expect(apiClient.submitEnquiry).toHaveBeenCalledTimes(2);
  });
});
