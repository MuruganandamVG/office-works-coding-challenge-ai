import type { Product } from "../../models/product.js";
import type { ProductProvider } from "./ProductProvider.js";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class CachedProductProvider implements ProductProvider {
  private products: CacheEntry<Product[]> | undefined;
  private categories: CacheEntry<string[]> | undefined;
  private readonly productsById = new Map<string, CacheEntry<Product | null>>();
  private readonly ttlMs: number;

  constructor(
    private readonly provider: ProductProvider,
    ttlSeconds = 300
  ) {
    if (!Number.isFinite(ttlSeconds) || ttlSeconds < 0) {
      throw new RangeError("Cache TTL must be a non-negative number");
    }
    this.ttlMs = ttlSeconds * 1_000;
  }

  async listProducts(): Promise<Product[]> {
    if (this.isFresh(this.products)) {
      return this.products.value;
    }
    const value = await this.provider.listProducts();
    this.products = this.createEntry(value);
    return value;
  }

  async getProduct(id: string): Promise<Product | null> {
    const cached = this.productsById.get(id);
    if (this.isFresh(cached)) {
      return cached.value;
    }
    const value = await this.provider.getProduct(id);
    this.productsById.set(id, this.createEntry(value));
    return value;
  }

  async listCategories(): Promise<string[]> {
    if (this.isFresh(this.categories)) {
      return this.categories.value;
    }
    const value = await this.provider.listCategories();
    this.categories = this.createEntry(value);
    return value;
  }

  private isFresh<T>(entry: CacheEntry<T> | undefined): entry is CacheEntry<T> {
    return entry !== undefined && Date.now() < entry.expiresAt;
  }

  private createEntry<T>(value: T): CacheEntry<T> {
    return {
      value,
      expiresAt: Date.now() + this.ttlMs
    };
  }
}
