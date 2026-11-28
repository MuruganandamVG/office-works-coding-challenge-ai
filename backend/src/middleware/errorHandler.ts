import type { ErrorRequestHandler } from "express";
import { ApiError, EmailError, UpstreamError } from "../models/errors.js";

function getBodyParserErrorType(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return undefined;
  }
  return typeof error.type === "string" ? error.type : undefined;
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message
      }
    });
    return;
  }

  if (error instanceof UpstreamError) {
    res.status(502).json({
      error: {
        code: "UPSTREAM_ERROR",
        message: "The product data source is unavailable."
      }
    });
    return;
  }

  if (error instanceof EmailError) {
    res.status(502).json({
      error: {
        code: "EMAIL_FAILED",
        message: "The enquiry could not be sent. Please try again."
      }
    });
    return;
  }

  const bodyParserErrorType = getBodyParserErrorType(error);
  if (bodyParserErrorType === "entity.parse.failed") {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "The request body must be valid JSON."
      }
    });
    return;
  }
  if (bodyParserErrorType === "entity.too.large") {
    res.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "The request body is too large."
      }
    });
    return;
  }

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred."
    }
  });
};
