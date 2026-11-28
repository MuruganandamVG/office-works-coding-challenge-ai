import type { RequestHandler } from "express";

interface RateLimitWindow {
  count: number;
  resetsAt: number;
}

export interface RateLimitStore {
  consume(key: string, limit: number, windowMs: number): Promise<boolean>;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly windows = new Map<string, RateLimitWindow>();
  private nextCleanupAt = 0;

  async consume(key: string, limit: number, windowMs: number): Promise<boolean> {
    const now = Date.now();
    if (now >= this.nextCleanupAt) {
      for (const [windowKey, entry] of this.windows) {
        if (entry.resetsAt <= now) {
          this.windows.delete(windowKey);
        }
      }
      this.nextCleanupAt = now + windowMs;
    }

    const current = this.windows.get(key);
    if (!current || current.resetsAt <= now) {
      this.windows.set(key, { count: 1, resetsAt: now + windowMs });
      return true;
    }
    if (current.count >= limit) {
      return false;
    }

    current.count += 1;
    return true;
  }
}

export function createRateLimitMiddleware(store: RateLimitStore): RequestHandler {
  return async (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const allowed = await store.consume(ip, 5, 60_000);
    if (!allowed) {
      res.setHeader("Retry-After", "60");
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many enquiries. Please try again later."
        }
      });
      return;
    }
    next();
  };
}
