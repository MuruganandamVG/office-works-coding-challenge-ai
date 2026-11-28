import type { CategoryProducts, EnquiryRequest, Product } from "./types.js";

export class ApiClientError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidResponse(): ApiClientError {
  return new ApiClientError(
    "INVALID_RESPONSE",
    "The catalogue service returned an invalid response.",
    502
  );
}

function parseProduct(value: unknown): Product {
  if (!isRecord(value) || !isRecord(value.rating)) {
    throw invalidResponse();
  }

  const { id, title, price, description, category, image } = value;
  const { rate, count } = value.rating;
  if (
    typeof id !== "number" || !Number.isInteger(id)
    || typeof title !== "string"
    || typeof price !== "number" || !Number.isFinite(price)
    || typeof description !== "string"
    || typeof category !== "string"
    || typeof image !== "string"
    || typeof rate !== "number" || !Number.isFinite(rate)
    || typeof count !== "number" || !Number.isInteger(count)
  ) {
    throw invalidResponse();
  }

  return {
    id,
    title,
    price,
    description,
    category,
    image,
    rating: { rate, count }
  };
}

function parseProducts(value: unknown): Product[] {
  if (!Array.isArray(value)) {
    throw invalidResponse();
  }
  return value.map(parseProduct);
}

function parseCategories(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw invalidResponse();
  }
  return value;
}

function parseCategoryProducts(value: unknown): CategoryProducts {
  if (!isRecord(value)) {
    throw invalidResponse();
  }
  return {
    topRated: parseProducts(value.topRated),
    more: parseProducts(value.more)
  };
}

function parseEnquiryResponse(value: unknown): { ok: true } {
  if (!isRecord(value) || value.ok !== true) {
    throw invalidResponse();
  }
  return { ok: true };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiClientError(
      "NETWORK_ERROR",
      "Could not connect to the catalogue service.",
      0
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiClientError(
      "INVALID_RESPONSE",
      "The catalogue service returned invalid JSON.",
      response.status
    );
  }

  if (!response.ok) {
    if (isRecord(payload) && isRecord(payload.error)) {
      const { code, message } = payload.error;
      if (typeof code === "string" && typeof message === "string") {
        throw new ApiClientError(code, message, response.status);
      }
    }
    throw new ApiClientError(
      "REQUEST_FAILED",
      "The request could not be completed.",
      response.status
    );
  }

  return payload;
}

export const apiClient = {
  async getFeatured(): Promise<Product[]> {
    return parseProducts(await request("/featured"));
  },

  async getCategories(): Promise<string[]> {
    return parseCategories(await request("/categories"));
  },

  async getCategoryProducts(name: string): Promise<CategoryProducts> {
    return parseCategoryProducts(
      await request(`/categories/${encodeURIComponent(name)}/products`)
    );
  },

  async searchProducts(term: string): Promise<Product[]> {
    const query = new URLSearchParams({ search: term });
    return parseProducts(await request(`/products?${query.toString()}`));
  },

  async getProduct(id: string): Promise<Product> {
    return parseProduct(await request(`/products/${encodeURIComponent(id)}`));
  },

  async submitEnquiry(enquiry: EnquiryRequest): Promise<{ ok: true }> {
    return parseEnquiryResponse(await request("/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(enquiry)
    }));
  }
};
