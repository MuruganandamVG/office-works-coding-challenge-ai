import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import type { Product } from "../src/models/product.js";
import type { EmailSender, OutboundEmail } from "../src/providers/email/EmailSender.js";
import type { ProductProvider } from "../src/providers/product/ProductProvider.js";

const product: Product = {
  id: 1,
  title: "Test product",
  price: 25,
  description: "Test description",
  category: "test",
  image: "https://example.test/product.jpg",
  rating: { rate: 4, count: 10 }
};

const validBody = {
  productId: "1",
  name: "Customer Name",
  email: "customer@example.test",
  phone: "+1 (555) 123-4567",
  message: "Please send me more information.",
  website: ""
};

function createTestApp(options: {
  getProduct?: ProductProvider["getProduct"];
  sendEmail?: EmailSender["send"];
} = {}) {
  const productProvider: ProductProvider = {
    listProducts: async () => [product],
    getProduct: vi.fn(options.getProduct ?? (async () => product)),
    listCategories: async () => ["test"]
  };
  const emailSender: EmailSender = {
    send: vi.fn(options.sendEmail ?? (async (_email: OutboundEmail) => {}))
  };
  const app = createApp({
    productProvider,
    featuredProductIds: ["1"],
    topRatedPerCategory: 3,
    corsOrigin: "http://localhost:8080",
    emailSender,
    emailFrom: "catalogue@example.test",
    salesInboxEmail: "sales@example.test"
  });
  return { app, emailSender, productProvider };
}

describe("enquiry route", () => {
  it("sends a plain-text enquiry with server-side product details", async () => {
    const { app, emailSender } = createTestApp();
    const response = await request(app).post("/api/enquiries").send(validBody);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ ok: true });
    expect(emailSender.send).toHaveBeenCalledWith({
      from: "catalogue@example.test",
      to: "sales@example.test",
      replyTo: "customer@example.test",
      subject: "New product catalogue enquiry",
      text: expect.stringContaining("Product: Test product")
    });
    expect(emailSender.send).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining("Product ID: 1")
      })
    );
  });

  it("returns success without looking up or emailing a honeypot submission", async () => {
    const { app, emailSender, productProvider } = createTestApp();
    const response = await request(app)
      .post("/api/enquiries")
      .send({ ...validBody, website: "https://spam.example" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ ok: true });
    expect(productProvider.getProduct).not.toHaveBeenCalled();
    expect(emailSender.send).not.toHaveBeenCalled();
  });

  it.each([
    { ...validBody, name: "" },
    { ...validBody, email: "not-an-email" },
    { ...validBody, phone: "12x456" },
    { ...validBody, message: "" },
    { ...validBody, message: "x".repeat(1_001) },
    { ...validBody, productId: "invalid" }
  ])("rejects invalid enquiry input", async (body) => {
    const { app, emailSender } = createTestApp();
    const response = await request(app).post("/api/enquiries").send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(emailSender.send).not.toHaveBeenCalled();
  });

  it("returns a validation error for malformed JSON", async () => {
    const { app } = createTestApp();
    const response = await request(app)
      .post("/api/enquiries")
      .set("Content-Type", "application/json")
      .send('{"productId":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns not found when the requested product does not exist", async () => {
    const { app, emailSender } = createTestApp({ getProduct: async () => null });
    const response = await request(app).post("/api/enquiries").send(validBody);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(emailSender.send).not.toHaveBeenCalled();
  });

  it("returns an email error and no success response when sending fails", async () => {
    const { app } = createTestApp({
      sendEmail: async () => {
        throw new Error("SMTP credentials or server details");
      }
    });
    const response = await request(app).post("/api/enquiries").send(validBody);

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      error: {
        code: "EMAIL_FAILED",
        message: "The enquiry could not be sent. Please try again."
      }
    });
  });

  it("limits the endpoint to five requests per minute per IP", async () => {
    const { app, emailSender } = createTestApp();
    const responses = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      responses.push(await request(app).post("/api/enquiries").send(validBody));
    }

    expect(responses.slice(0, 5).every((response) => response.status === 201)).toBe(true);
    expect(responses[5]?.status).toBe(429);
    expect(responses[5]?.body.error.code).toBe("RATE_LIMITED");
    expect(emailSender.send).toHaveBeenCalledTimes(5);
  });
});
