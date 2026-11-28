# SPEC — Product Catalogue PoC

## 1. Goal
A proof of concept an entrepreneur can click through: **home (featured), category browse, search, product detail, enquiry**. It must be a foundation that can grow, not a throwaway. Product data source, look and feel, and email provider are all expected to change.

Time-box: 2-3 hours. Optimise for clear boundaries, justified cuts and a tested critical path, not feature count.

## 2. Stack (state the reasons in README)
| Layer | Choice | Why |
|---|---|---|
| Client | React + TypeScript (Vite), React Router | Allowed option, fast setup, easy to restyle |
| Backend | Node.js + TypeScript, Express, zod | Allowed option, same language as client, simple to explain |
| Email | nodemailer over SMTP; Mailpit locally | No paid account; swappable behind `EmailSender` |
| Tests | Vitest, Supertest, React Testing Library | One test runner across the repo |
| Run | docker compose (web, api, mailpit) | One command for the reviewer |

## 3. Repo layout
```
/
  AGENTS.md  SPEC.md  README.md  DECISIONS.md  AI_USAGE.md
  docker-compose.yml  .env.example
  backend/
    src/
      app.ts                 # createApp(deps) composition root for HTTP
      server.ts              # reads env, builds real deps, listens
      config.ts              # env parsing with zod
      routes/                # products.ts, categories.ts, enquiries.ts
      services/              # catalogue.service.ts, enquiry.service.ts
      providers/
        product/             # ProductProvider.ts (interface), FakeStoreProvider.ts, CachedProductProvider.ts
        email/               # EmailSender.ts (interface), SmtpEmailSender.ts
      domain/                # Product type, errors
      middleware/            # error handler, rate limit
    test/
    Dockerfile
  frontend/
    src/
      api/                   # the ONLY place that calls the backend
      pages/                 # Home, Category, Search, Product
      components/            # ProductCard, ProductGrid, SearchBar, EnquiryForm, states
      styles/tokens.css      # all design tokens (colours, spacing, fonts)
    test/
    Dockerfile               # build with Vite, serve with nginx, proxy /api to api
```

## 4. Domain
Fake Store API base: `https://fakestoreapi.com` (provider config via env `FAKESTORE_BASE_URL`).
Endpoints used by the provider: `/products`, `/products/categories`, `/products/{id}`.
Product shape (validate with zod at the provider boundary, then map to our own `Product`):
`id:number, title, price:number, description, category, image(url), rating:{rate:number, count:number}`.

`ProductProvider` interface (our contract, independent of Fake Store):
```ts
listProducts(): Promise<Product[]>
getProduct(id: string): Promise<Product | null>
listCategories(): Promise<string[]>
```
`CachedProductProvider` wraps any provider with a short in-memory TTL cache (env `CACHE_TTL_SECONDS`, default 300). Upstream timeout 5s. On upstream failure with no cache: throw `UpstreamError` -> HTTP 502.

## 5. API (all under `/api`)
| Method | Path | Behaviour |
|---|---|---|
| GET | `/featured` | The 5 configured featured products, in configured order. Skip ids that no longer exist. |
| GET | `/categories` | List of category names. |
| GET | `/categories/:name/products` | `{ topRated: Product[], more: Product[] }`. 404 if the category does not exist. |
| GET | `/products?search=term` | Products whose **title, description or category** contains the term (case-insensitive, trimmed). Empty or missing/blank term -> 400 `VALIDATION_ERROR`. Max term length 100. |
| GET | `/products/:id` | One product. 404 if not found. |
| POST | `/enquiries` | Body below. 201 on success. |
| GET | `/health` | `{ status: "ok" }` for container health checks. |

Enquiry body (zod):
```
productId: string (required, must exist)
name: string 1-100
email: valid email
phone: optional string, 6-20 chars, digits/space/+/-/() only
message: string 1-1000
website: string (honeypot; must be empty, silently return 201 without sending if filled)
```
Behaviour: look up product server-side (do not trust client title/price) -> build plain-text email to `SALES_INBOX_EMAIL` (from `EMAIL_FROM`, reply-to the customer) containing contact details, product id/title and message -> send via `EmailSender` -> return `201 { "ok": true }`. Return 404 for unknown product, 400 for invalid input, 502 `EMAIL_FAILED` if sending fails (customer must **not** see "thank you" unless the email was accepted). Rate limit: 5 requests/minute/IP.

Error shape for every failure: `{ "error": { "code": "...", "message": "..." } }`.

## 6. Frontend behaviour
- **Home**: "Top rated" section with the 5 featured products (card: image, title, price, rating).
- **Category links** in the header/nav (from `/categories`). Category page shows a "Top rated" block then "More in {category}".
- **Search bar** in the header; submitting navigates to `/search?q=term` and shows only matches. Search button disabled for blank input. Show "no results" state.
- **Product card** is a link to `/products/:id`.
- **Product page**: full details and an **Enquire** button that opens the enquiry form (modal or inline). Client-side validation mirrors the server. On success show a "Thank you" message; on failure show a retryable error. Disable submit while sending.
- Every data view has loading, empty and error states. Responsive, accessible basics (labels, alt text, focus states).
- All styling values come from `styles/tokens.css` so a redesign is a token change.

## 7. Configuration (`.env.example`, no secrets)
```
PORT=3001
FAKESTORE_BASE_URL=https://fakestoreapi.com
FEATURED_PRODUCT_IDS=1,5,9,13,17        # curated list; edit freely
TOP_RATED_PER_CATEGORY=3
CACHE_TTL_SECONDS=300
CORS_ORIGIN=http://localhost:8080
SMTP_HOST=mailpit
SMTP_PORT=1025
EMAIL_FROM=catalogue@example.test
SALES_INBOX_EMAIL=sales@example.test
```
Mailpit UI at http://localhost:8025 is where the reviewer sees the sales email. Web at http://localhost:8080, API at http://localhost:3001.

## 8. Assumptions (copy into DECISIONS.md and keep updated)
1. "Chosen top rated" featured products = a curated list of ids in config, not computed.
2. Category "top rated" = highest `rating.rate`, tie-broken by `rating.count`; the first `TOP_RATED_PER_CATEGORY` form the top block, the rest are "more".
3. Search matches title, description and category with a simple case-insensitive substring match; blank search is a validation error.
4. The enquiry form collects name, email, optional phone and message for one product; enquiries are only emailed, not stored.
5. "Sales inbox" is a configurable address; locally Mailpit catches the mail.
6. Prices are shown as given by the data source with a `$` symbol; no currency handling.

## 9. Deliberately out of scope (list with reasons in DECISIONS.md)
Auth/accounts, cart/checkout, database or enquiry persistence, pagination, admin UI for featured products, i18n, advanced search ranking, image hosting, production IaC. Say what you would do next with another day (e.g. persist enquiries and retry email via a queue, real product source behind the same interface, pagination, e2e tests, CI, AWS deploy on ECS/Fargate).

## 10. Build order (one slice per prompt; stop and report after each)
1. Scaffold: repo layout, TypeScript configs, lint, test runners, `.env.example`, empty `docker-compose.yml`.
2. Backend domain + `ProductProvider` interface + `FakeStoreProvider` (with zod validation) + `CachedProductProvider` + tests with a stubbed `fetch`.
3. Catalogue service + routes (`featured`, `categories`, `categories/:name/products`, `products`, `products/:id`) + error handler + Supertest tests using a fake provider.
4. Enquiry: `EmailSender` interface, `SmtpEmailSender`, enquiry service + route + rate limit + honeypot + tests (success, validation, unknown product, email failure).
5. Frontend scaffold + tokens + `api/` client + routing + layout/nav.
6. Pages: Home, Category, Search, Product, with loading/empty/error states.
7. Enquiry form + thank-you flow + frontend tests (home list, search, form validation and success).
8. Docker: backend and frontend Dockerfiles, compose with Mailpit, health checks. Verify from a clean clone: `cp .env.example .env && docker compose up`.
9. Docs: README, DECISIONS.md. (Owner writes AI_USAGE.md and the time-spent section.)

## 11. Acceptance checklist (map to the original criteria)
- [ ] Home shows exactly the 5 configured featured products.
- [ ] Clicking a category shows its top-rated products and then additional products.
- [ ] Search shows only products matching the term.
- [ ] Clicking a product tile opens its detail page.
- [ ] Enquiry submit sends an email to the sales inbox (visible in Mailpit) and shows a "Thank you" message.
- [ ] Client never calls Fake Store directly (check network tab).
- [ ] No secrets committed; `.env.example` present.
- [ ] Runs from a clean clone in under 10 minutes using the README only.
- [ ] Tests pass for backend and frontend critical paths.
