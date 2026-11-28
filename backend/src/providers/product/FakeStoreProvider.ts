import { z } from "zod";
import { UpstreamError } from "../../models/errors.js";
import type { Product } from "../../models/product.js";
import type { ProductProvider } from "./ProductProvider.js";

const productSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  price: z.number().finite(),
  description: z.string(),
  category: z.string(),
  image: z.string().url(),
  rating: z.object({
    rate: z.number().finite(),
    count: z.number().int()
  })
});

const productsSchema = z.array(productSchema);
const categoriesSchema = z.array(z.string());

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

export class FakeStoreProvider implements ProductProvider {
  private readonly baseUrl: string;

  constructor(
    baseUrl: string,
    private readonly fetcher: Fetcher = fetch,
    private readonly timeoutMs = 5_000
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async listProducts(): Promise<Product[]> {
    return this.request("/products", productsSchema);
  }

  async getProduct(id: string): Promise<Product | null> {
    const response = await this.fetch(`${this.baseUrl}/products/${encodeURIComponent(id)}`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new UpstreamError(`Product data source returned HTTP ${response.status}`);
    }

    const body = await this.parseJson(response);
    if (body === null) {
      return null;
    }

    const result = productSchema.safeParse(body);
    if (!result.success) {
      throw new UpstreamError("Product data source returned an invalid product");
    }
    return result.data;
  }

  async listCategories(): Promise<string[]> {
    return this.request("/products/categories", categoriesSchema);
  }

  private async request<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    const response = await this.fetch(`${this.baseUrl}${path}`);
    if (!response.ok) {
      throw new UpstreamError(`Product data source returned HTTP ${response.status}`);
    }

    const body = await this.parseJson(response);
    const result = schema.safeParse(body);
    if (!result.success) {
      throw new UpstreamError("Product data source returned an invalid response");
    }
    return result.data;
  }

  private async fetch(url: string): Promise<Response> {
    try {
      return await this.fetcher(url, {
        signal: AbortSignal.timeout(this.timeoutMs)
      });
    } catch {
      throw new UpstreamError();
    }
  }

  private async parseJson(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      throw new UpstreamError("Product data source returned invalid JSON");
    }
  }
}
