import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../models/errors.js";
import { CatalogueService } from "../services/catalogue.service.js";

const searchQuerySchema = z.object({
  search: z.string().trim().min(1).max(100)
});
const productIdSchema = z.string().regex(/^[1-9]\d*$/);

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ApiError(400, "VALIDATION_ERROR", "The request contains invalid input.");
  }
  return result.data;
}

export function createProductsRouter(catalogue: CatalogueService): Router {
  const router = Router();

  router.get("/featured", async (_req, res) => {
    res.json(await catalogue.getFeatured());
  });

  router.get("/products", async (req, res) => {
    const { search } = parseOrThrow(searchQuerySchema, req.query);
    res.json(await catalogue.searchProducts(search));
  });

  router.get("/products/:id", async (req, res) => {
    const id = parseOrThrow(productIdSchema, req.params.id);
    const product = await catalogue.getProduct(id);
    if (!product) {
      throw new ApiError(404, "NOT_FOUND", "Product not found.");
    }
    res.json(product);
  });

  return router;
}
