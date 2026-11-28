import nodemailer from "nodemailer";
import type { EmailSender, OutboundEmail } from "./EmailSender.js";

interface MailTransport {
  sendMail(email: OutboundEmail): Promise<{
    accepted: unknown[];
    rejected: unknown[];
  }>;
}

export class SmtpEmailSender implements EmailSender {
  private readonly transporter: MailTransport;

  constructor(host: string, port: number, transporter?: MailTransport) {
    this.transporter = (
      transporter ?? nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        connectionTimeout: 5_000,
        greetingTimeout: 5_000,
        socketTimeout: 10_000
      })
    );
  }

  async send(email: OutboundEmail): Promise<void> {
    const result = await this.transporter.sendMail(email);
    if (result.accepted.length === 0 || result.rejected.length > 0) {
      throw new Error("SMTP server did not accept the sales inbox recipient");
    }
  }
}
