import { describe, expect, it, vi } from "vitest";
import { UpstreamError } from "../src/models/errors.js";
import type { Product } from "../src/models/product.js";
import { CachedProductProvider } from "../src/providers/product/CachedProductProvider.js";
import { FakeStoreProvider } from "../src/providers/product/FakeStoreProvider.js";
import type { ProductProvider } from "../src/providers/product/ProductProvider.js";

const sampleProduct: Product = {
  id: 1,
  title: "Test item",
  price: 12.5,
  description: "A test product",
  category: "test",
  image: "https://example.test/item.jpg",
  rating: {
    rate: 4.5,
    count: 10
  }
};

function fakeResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe("FakeStoreProvider", () => {
  it("validates and returns upstream product data", async () => {
    const fetcher = vi.fn(async () => fakeResponse([sampleProduct]));
    const provider = new FakeStoreProvider("https://store.example", fetcher);

    await expect(provider.listProducts()).resolves.toEqual([sampleProduct]);
    expect(fetcher).toHaveBeenCalledWith(
      "https://store.example/products",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("turns invalid upstream product data into an UpstreamError", async () => {
    const fetcher = vi.fn(async () => fakeResponse([{ ...sampleProduct, price: "12.5" }]));
    const provider = new FakeStoreProvider("https://store.example", fetcher);

    await expect(provider.listProducts()).rejects.toBeInstanceOf(UpstreamError);
  });

  it("turns non-success upstream responses into an UpstreamError", async () => {
    const fetcher = vi.fn(async () => fakeResponse({}, 503));
    const provider = new FakeStoreProvider("https://store.example/", fetcher);

    await expect(provider.listProducts()).rejects.toBeInstanceOf(UpstreamError);
    expect(fetcher).toHaveBeenCalledWith(
      "https://store.example/products",
      expect.any(Object)
    );
  });

  it("turns malformed upstream JSON into an UpstreamError", async () => {
    const fetcher = vi.fn(async () => new Response("{", { status: 200 }));
    const provider = new FakeStoreProvider("https://store.example", fetcher);

    await expect(provider.listCategories()).rejects.toBeInstanceOf(UpstreamError);
  });

  it("maps a missing upstream product to null", async () => {
    const fetcher = vi.fn(async () => fakeResponse({}, 404));
    const provider = new FakeStoreProvider("https://store.example", fetcher);

    await expect(provider.getProduct("999")).resolves.toBeNull();
  });

  it("turns network failures into an UpstreamError", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("network details");
    });
    const provider = new FakeStoreProvider("https://store.example", fetcher);

    await expect(provider.listCategories()).rejects.toBeInstanceOf(UpstreamError);
  });
});

describe("CachedProductProvider", () => {
  it("caches values until the TTL expires", async () => {
    vi.useFakeTimers();
    const provider: ProductProvider = {
      listProducts: vi.fn().mockResolvedValue([sampleProduct]),
      getProduct: vi.fn().mockResolvedValue(sampleProduct),
      listCategories: vi.fn().mockResolvedValue(["test"])
    };
    const cached = new CachedProductProvider(provider, 1);

    await cached.listProducts();
    await cached.listProducts();
    expect(provider.listProducts).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1_001);
    await cached.listProducts();
    expect(provider.listProducts).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("does not cache a failed provider call", async () => {
    const provider: ProductProvider = {
      listProducts: vi.fn().mockRejectedValue(new UpstreamError()),
      getProduct: vi.fn().mockResolvedValue(null),
      listCategories: vi.fn().mockResolvedValue([])
    };
    const cached = new CachedProductProvider(provider);

    await expect(cached.listProducts()).rejects.toBeInstanceOf(UpstreamError);
    expect(provider.listProducts).toHaveBeenCalledTimes(1);
  });
});
