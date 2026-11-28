import { describe, expect, it, vi } from "vitest";
import { SmtpEmailSender } from "../src/providers/email/SmtpEmailSender.js";
import type { OutboundEmail } from "../src/providers/email/EmailSender.js";

const email: OutboundEmail = {
  from: "catalogue@example.test",
  to: "sales@example.test",
  replyTo: "customer@example.test",
  subject: "New product catalogue enquiry",
  text: "A plain-text enquiry"
};

describe("SmtpEmailSender", () => {
  it("resolves when SMTP accepts the sales recipient", async () => {
    const sendMail = vi.fn().mockResolvedValue({
      accepted: ["sales@example.test"],
      rejected: []
    });
    const sender = new SmtpEmailSender("mailpit", 1025, { sendMail });

    await expect(sender.send(email)).resolves.toBeUndefined();
    expect(sendMail).toHaveBeenCalledWith(email);
  });

  it("fails when SMTP rejects the sales recipient", async () => {
    const sendMail = vi.fn().mockResolvedValue({
      accepted: [],
      rejected: ["sales@example.test"]
    });
    const sender = new SmtpEmailSender("mailpit", 1025, { sendMail });

    await expect(sender.send(email)).rejects.toThrow(
      "SMTP server did not accept the sales inbox recipient"
    );
  });
});
