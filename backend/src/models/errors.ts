export class UpstreamError extends Error {
  constructor(message = "The product data source is unavailable") {
    super(message);
    this.name = "UpstreamError";
  }
}

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class EmailError extends Error {
  constructor() {
    super("The enquiry email could not be sent");
    this.name = "EmailError";
  }
}
