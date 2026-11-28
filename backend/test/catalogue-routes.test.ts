import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { UpstreamError } from "../src/models/errors.js";
import type { Product } from "../src/models/product.js";
import type { EmailSender } from "../src/providers/email/EmailSender.js";
import type { ProductProvider } from "../src/providers/product/ProductProvider.js";

const products: Product[] = [
  {
    id: 1,
    title: "Alpha jacket",
    price: 10,
    description: "Warm outerwear",
    category: "clothing",
    image: "https://example.test/1.jpg",
    rating: { rate: 4.5, count: 10 }
  },
  {
    id: 2,
    title: "Beta coat",
    price: 20,
    description: "A waterproof jacket",
    category: "clothing",
    image: "https://example.test/2.jpg",
    rating: { rate: 4.5, count: 20 }
  },
  {
    id: 3,
    title: "Gamma mug",
    price: 5,
    description: "Ceramic cup",
    category: "home",
    image: "https://example.test/3.jpg",
    rating: { rate: 3, count: 30 }
  },
  {
    id: 4,
    title: "Delta boots",
    price: 30,
    description: "Leather footwear",
    category: "clothing",
    image: "https://example.test/4.jpg",
    rating: { rate: 4, count: 50 }
  }
];

function createTestApp(overrides: Partial<ProductProvider> = {}) {
  const provider: ProductProvider = {
    listProducts: async () => products,
    getProduct: async (id) => products.find((product) => String(product.id) === id) ?? null,
    listCategories: async () => ["clothing", "home"],
    ...overrides
  };
  const emailSender: EmailSender = { send: async () => {} };
  return createApp({
    productProvider: provider,
    featuredProductIds: ["3", "1", "99", "2"],
    topRatedPerCategory: 2,
    corsOrigin: "http://localhost:8080",
    emailSender,
    emailFrom: "catalogue@example.test",
    salesInboxEmail: "sales@example.test"
  });
}

describe("catalogue routes", () => {
  it("returns a healthy status without calling providers", async () => {
    const response = await request(createTestApp()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("returns featured products in configured order and skips missing IDs", async () => {
    const response = await request(createTestApp()).get("/api/featured");

    expect(response.status).toBe(200);
    expect(response.body.map((product: Product) => product.id)).toEqual([3, 1, 2]);
  });

  it("lists categories", async () => {
    const response = await request(createTestApp()).get("/api/categories");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(["clothing", "home"]);
  });

  it("splits category products by rating, using rating count to break ties", async () => {
    const response = await request(createTestApp()).get("/api/categories/clothing/products");

    expect(response.status).toBe(200);
    expect(response.body.topRated.map((product: Product) => product.id)).toEqual([2, 1]);
    expect(response.body.more.map((product: Product) => product.id)).toEqual([4]);
  });

  it("returns 404 for an unknown category", async () => {
    const response = await request(createTestApp()).get("/api/categories/unknown/products");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("CATEGORY_NOT_FOUND");
  });

  it("searches title, description, and category case-insensitively", async () => {
    const response = await request(createTestApp()).get("/api/products?search=JACK");

    expect(response.status).toBe(200);
    expect(response.body.map((product: Product) => product.id)).toEqual([1, 2]);
  });

  it.each(["", "   "])("rejects a blank search term (%j)", async (search) => {
    const response = await request(createTestApp())
      .get("/api/products")
      .query({ search });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects search terms longer than 100 characters", async () => {
    const response = await request(createTestApp())
      .get("/api/products")
      .query({ search: "a".repeat(101) });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns a product by ID", async () => {
    const response = await request(createTestApp()).get("/api/products/1");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(products[0]);
  });

  it("returns 404 when a product does not exist", async () => {
    const response = await request(createTestApp()).get("/api/products/999");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("uses a consistent error response when the provider fails", async () => {
    const app = createTestApp({
      listProducts: async () => {
        throw new UpstreamError("internal provider details");
      }
    });
    const response = await request(app).get("/api/featured");

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      error: {
        code: "UPSTREAM_ERROR",
        message: "The product data source is unavailable."
      }
    });
  });

  it("returns the standard error shape for unknown routes", async () => {
    const response = await request(createTestApp()).get("/api/missing");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Resource not found."
      }
    });
  });
});
