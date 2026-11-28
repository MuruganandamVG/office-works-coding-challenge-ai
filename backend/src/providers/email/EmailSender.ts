export interface OutboundEmail {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  send(email: OutboundEmail): Promise<void>;
}
