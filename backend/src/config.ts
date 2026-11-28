import { z } from "zod";

const emptyToUndefined = (value: unknown) => (
  typeof value === "string" && value.trim() === "" ? undefined : value
);

const configSchema = z.object({
  PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().positive().default(3001)
  ),
  FAKESTORE_BASE_URL: z.string().url().default("https://fakestoreapi.com"),
  FEATURED_PRODUCT_IDS: z.string().default("1,5,9,13,17")
    .transform((value) => value.split(",").map((id) => id.trim()))
    .pipe(z.array(z.string().regex(/^[1-9]\d*$/)).min(1)),
  TOP_RATED_PER_CATEGORY: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().nonnegative().default(3)
  ),
  CACHE_TTL_SECONDS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().nonnegative().default(300)
  ),
  CORS_ORIGIN: z.string().url().default("http://localhost:8080"),
  SMTP_HOST: z.string().min(1).default("mailpit"),
  SMTP_PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(65_535).default(1025)
  ),
  EMAIL_FROM: z.string().email().default("catalogue@example.test"),
  SALES_INBOX_EMAIL: z.string().email().default("sales@example.test")
}).transform((environment) => ({
  port: environment.PORT,
  fakeStoreBaseUrl: environment.FAKESTORE_BASE_URL,
  featuredProductIds: environment.FEATURED_PRODUCT_IDS,
  topRatedPerCategory: environment.TOP_RATED_PER_CATEGORY,
  cacheTtlSeconds: environment.CACHE_TTL_SECONDS,
  corsOrigin: environment.CORS_ORIGIN,
  smtpHost: environment.SMTP_HOST,
  smtpPort: environment.SMTP_PORT,
  emailFrom: environment.EMAIL_FROM,
  salesInboxEmail: environment.SALES_INBOX_EMAIL
}));

export type AppConfig = z.infer<typeof configSchema>;

export function parseConfig(environment: NodeJS.ProcessEnv): AppConfig {
  const result = configSchema.safeParse(environment);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}

export const config = parseConfig(process.env);
