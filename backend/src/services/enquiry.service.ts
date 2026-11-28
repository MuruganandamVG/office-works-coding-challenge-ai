import { ApiError, EmailError } from "../models/errors.js";
import type { ProductProvider } from "../providers/product/ProductProvider.js";
import type { EmailSender } from "../providers/email/EmailSender.js";

export interface EnquiryInput {
  productId: string;
  name: string;
  email: string;
  phone?: string | undefined;
  message: string;
  website: string;
}

export class EnquiryService {
  constructor(
    private readonly products: ProductProvider,
    private readonly emailSender: EmailSender,
    private readonly emailFrom: string,
    private readonly salesInboxEmail: string
  ) {}

  async submit(enquiry: EnquiryInput): Promise<void> {
    if (enquiry.website !== "") {
      return;
    }

    const product = await this.products.getProduct(enquiry.productId);
    if (!product) {
      throw new ApiError(404, "NOT_FOUND", "Product not found.");
    }

    const phone = enquiry.phone ? `Phone: ${enquiry.phone}` : "Phone: Not provided";
    const email = {
      from: this.emailFrom,
      to: this.salesInboxEmail,
      replyTo: enquiry.email,
      subject: "New product catalogue enquiry",
      text: [
        `Name: ${enquiry.name}`,
        `Email: ${enquiry.email}`,
        phone,
        `Product ID: ${product.id}`,
        `Product: ${product.title}`,
        "",
        "Message:",
        enquiry.message
      ].join("\n")
    };

    try {
      await this.emailSender.send(email);
    } catch {
      throw new EmailError();
    }
  }
}
