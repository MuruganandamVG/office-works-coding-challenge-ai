import express, { type RequestHandler } from "express";
import helmet from "helmet";
import type { ProductProvider } from "./providers/product/ProductProvider.js";
import { CatalogueService } from "./services/catalogue.service.js";
import { createCategoriesRouter } from "./routes/categories.js";
import { createProductsRouter } from "./routes/products.js";
import { errorHandler } from "./middleware/errorHandler.js";
import {
  InMemoryRateLimitStore,
  type RateLimitStore
} from "./middleware/rateLimit.js";
import type { EmailSender } from "./providers/email/EmailSender.js";
import { EnquiryService } from "./services/enquiry.service.js";
import { createEnquiriesRouter } from "./routes/enquiries.js";

export interface AppDependencies {
  productProvider: ProductProvider;
  featuredProductIds: string[];
  topRatedPerCategory: number;
  corsOrigin: string;
  emailSender: EmailSender;
  emailFrom: string;
  salesInboxEmail: string;
  rateLimitStore?: RateLimitStore;
}

export function createApp(dependencies: AppDependencies) {
  const app = express();
  const catalogue = new CatalogueService(
    dependencies.productProvider,
    dependencies.featuredProductIds,
    dependencies.topRatedPerCategory
  );
  const enquiries = new EnquiryService(
    dependencies.productProvider,
    dependencies.emailSender,
    dependencies.emailFrom,
    dependencies.salesInboxEmail
  );
  const rateLimitStore = dependencies.rateLimitStore ?? new InMemoryRateLimitStore();
  const cors: RequestHandler = (req, res, next) => {
    const origin = req.get("origin");
    if (origin && origin !== dependencies.corsOrigin) {
      if (req.method === "OPTIONS") {
        res.status(403).json({
          error: {
            code: "CORS_FORBIDDEN",
            message: "This origin is not allowed."
          }
        });
        return;
      }
      next();
      return;
    }

    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", dependencies.corsOrigin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }

    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  };

  app.use(helmet());
  app.use(cors);
  app.use(express.json({ limit: "10kb" }));
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api", createProductsRouter(catalogue));
  app.use("/api", createCategoriesRouter(catalogue));
  app.use("/api", createEnquiriesRouter(enquiries, rateLimitStore));
  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Resource not found."
      }
    });
  });
  app.use(errorHandler);

  return app;
}
