# Decisions and assumptions

## Assumptions

1. The five "top rated" home products are a curated list of IDs in `FEATURED_PRODUCT_IDS`, rather than a rating calculation. The configured order is preserved; IDs that no longer exist are skipped.
2. A category's top-rated products are ranked by rating, then review count as a tie-breaker. `TOP_RATED_PER_CATEGORY` controls how many are shown in the top-rated section; remaining products are shown separately.
3. Search is a case-insensitive substring match against product title, description, or category. A missing or blank term is invalid rather than returning the full catalogue.
4. An enquiry is for one product and includes a name, email, optional phone number, and message. Enquiries are emailed, not persisted.
5. The sales inbox is configured with `SALES_INBOX_EMAIL`. In the local Compose setup, Mailpit captures the message instead of delivering it to a real inbox.
6. Numeric prices are displayed with a `$` symbol; currency conversion and localization are outside this PoC.

## Simplifications and out of scope

- Authentication, customer accounts, cart and checkout are omitted because the acceptance criteria focus on browsing and enquiries.
- Enquiry persistence and an email retry queue are omitted to keep the PoC stateless. A failed email send returns an error so the UI does not show a false success.
- Featured product IDs are configuration, not managed through an admin interface.
- Search uses a simple substring match rather than ranking, filters, or pagination.
- Fake Store product images are used directly; image hosting and transformation are not included.
- Internationalization and currency handling are omitted.
- Docker Compose is provided for local review. Production AWS infrastructure, deployment automation, and operational monitoring are not included.

## Growth beyond the PoC

The React client communicates only with the backend API. Catalogue and enquiry logic depend on the `ProductProvider` and `EmailSender` contracts, and concrete implementations are selected in the server composition root. A new product source or email transport can therefore be introduced behind those contracts without changing the HTTP routes or frontend.

**Trade-off — process-local state:** The cache and enquiry rate-limit store are in-memory and process-local. This keeps the single-instance PoC simple, but state is not shared across replicas and is lost on restart. A production multi-instance deployment should use a shared cache and rate-limit store, and should add durable enquiry storage and reliable email delivery. The containers can run on AWS-compatible infrastructure, but deployment configuration is not included.

## If I had another day

1. Persist enquiries and deliver email through a queue with retries and idempotency.
2. Add a shared cache and rate-limit implementation for multiple API instances.
3. Add end-to-end coverage for the full browser-to-email-capture path and a CI workflow.
4. Evaluate a production product source behind `ProductProvider`, with monitoring and an AWS deployment plan.
