import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../models/errors.js";
import { CatalogueService } from "../services/catalogue.service.js";

export function createCategoriesRouter(catalogue: CatalogueService): Router {
  const router = Router();

  router.get("/categories", async (_req, res) => {
    res.json(await catalogue.listCategories());
  });

  router.get("/categories/:name/products", async (req, res) => {
    const nameResult = z.string().min(1).safeParse(req.params.name);
    if (!nameResult.success) {
      throw new ApiError(400, "VALIDATION_ERROR", "The request contains invalid input.");
    }

    const result = await catalogue.getCategoryProducts(nameResult.data);
    if (!result) {
      throw new ApiError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    }
    res.json(result);
  });

  return router;
}
