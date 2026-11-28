import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../models/errors.js";
import { createRateLimitMiddleware, type RateLimitStore } from "../middleware/rateLimit.js";
import { EnquiryService } from "../services/enquiry.service.js";

const enquirySchema = z.object({
  productId: z.string().regex(/^[1-9]\d*$/),
  name: z.string().trim().min(1).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(20).regex(/^[\d\s()+-]+$/).optional(),
  message: z.string().trim().min(1).max(1000),
  website: z.string()
});

export function createEnquiriesRouter(
  enquiries: EnquiryService,
  rateLimitStore: RateLimitStore
): Router {
  const router = Router();

  router.post(
    "/enquiries",
    createRateLimitMiddleware(rateLimitStore),
    async (req, res) => {
      const result = enquirySchema.safeParse(req.body);
      if (!result.success) {
        throw new ApiError(400, "VALIDATION_ERROR", "The request contains invalid input.");
      }

      await enquiries.submit(result.data);
      res.status(201).json({ ok: true });
    }
  );

  return router;
}
