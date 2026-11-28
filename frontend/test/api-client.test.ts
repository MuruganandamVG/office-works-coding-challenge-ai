import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError, apiClient } from "../src/api/client.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiClient", () => {
  it("makes backend requests under /api and parses category data", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(["home", "clothing"]), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiClient.getCategories()).resolves.toEqual(["home", "clothing"]);
    expect(fetchMock).toHaveBeenCalledWith("/api/categories", undefined);
  });

  it("preserves the API error code and message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        error: {
          code: "NOT_FOUND",
          message: "Product not found."
        }
      }), { status: 404 })
    ));

    await expect(apiClient.getProduct("999")).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "Product not found.",
      status: 404
    });
  });

  it("rejects malformed success payloads instead of trusting their shape", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ id: "1" }]), { status: 200 })
    ));

    await expect(apiClient.getFeatured()).rejects.toBeInstanceOf(ApiClientError);
  });
});
