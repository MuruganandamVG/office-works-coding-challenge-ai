import { createApp } from "./app.js";
import { config } from "./config.js";
import { CachedProductProvider } from "./providers/product/CachedProductProvider.js";
import { FakeStoreProvider } from "./providers/product/FakeStoreProvider.js";
import { SmtpEmailSender } from "./providers/email/SmtpEmailSender.js";

const productProvider = new CachedProductProvider(
  new FakeStoreProvider(config.fakeStoreBaseUrl),
  config.cacheTtlSeconds
);

const app = createApp({
  productProvider,
  featuredProductIds: config.featuredProductIds,
  topRatedPerCategory: config.topRatedPerCategory,
  corsOrigin: config.corsOrigin,
  emailSender: new SmtpEmailSender(config.smtpHost, config.smtpPort),
  emailFrom: config.emailFrom,
  salesInboxEmail: config.salesInboxEmail
});

app.listen(config.port, () => {
  console.log(`Product catalogue API listening on port ${config.port}`);
});
