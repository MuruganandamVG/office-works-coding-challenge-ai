import { describe, expect, it } from "vitest";
import { parseConfig } from "../src/config.js";

describe("parseConfig", () => {
  it("uses the default cache TTL when it is not configured", () => {
    expect(parseConfig({}).cacheTtlSeconds).toBe(300);
  });

  it("parses CACHE_TTL_SECONDS from the environment", () => {
    expect(parseConfig({ CACHE_TTL_SECONDS: "45" }).cacheTtlSeconds).toBe(45);
  });

  it.each(["-1", "1.5", "invalid"])("rejects invalid CACHE_TTL_SECONDS: %s", (value) => {
    expect(() => parseConfig({ CACHE_TTL_SECONDS: value }))
      .toThrow(/CACHE_TTL_SECONDS/);
  });

  it("allows zero to disable cache retention", () => {
    expect(parseConfig({ CACHE_TTL_SECONDS: "0" }).cacheTtlSeconds).toBe(0);
  });
});
