# Let's Commerce

A product catalogue proof of concept for browsing products, searching the catalogue, and sending product enquiries.

## Stack

- **Client:** React, TypeScript, Vite, and React Router. This is an allowed web client, shares TypeScript with the backend, and is straightforward to restyle.
- **Backend:** Node.js, TypeScript, Express, and Zod. This is an allowed backend with a small HTTP layer and runtime validation at system boundaries.
- **Product data:** Fake Store API behind the `ProductProvider` interface. The frontend calls only the local `/api` endpoints.
- **Email:** Nodemailer over SMTP behind the `EmailSender` interface. Mailpit catches messages locally without requiring a paid service or account.
- **Tests:** Vitest, Supertest, and React Testing Library.
- **Run:** Docker Compose starts the web app, API, and Mailpit.

## Run locally

Requirements: Docker with the Compose plugin.

```sh
cp .env.example .env
docker compose up --build
```

Open:

- Web app: <http://localhost:8080>
- Mailpit inbox: <http://localhost:8025>
- API health check: <http://localhost:3001/health>

Submit an enquiry in the web app, then open Mailpit to see the captured email. In Docker, the API connects to Mailpit using SMTP at `mailpit:1025`; the default host-side SMTP port is `1025`.

Stop the services with `Ctrl+C`, or run `docker compose down` in another terminal.

### Configuration

`.env.example` contains local defaults and no credentials. Copy it to `.env` before starting Compose.

| Variable | Purpose |
|---|---|
| `PORT` | API listening port inside its container (default `3001`). |
| `FAKESTORE_BASE_URL` | Product data source URL. |
| `FEATURED_PRODUCT_IDS` | Comma-separated product IDs shown as featured, in display order. |
| `TOP_RATED_PER_CATEGORY` | Number of products in each category's top-rated section. |
| `CACHE_TTL_SECONDS` | In-memory product data cache lifetime; `0` disables retention. |
| `CORS_ORIGIN` | Allowed web origin for API requests. |
| `SMTP_HOST`, `SMTP_PORT` | SMTP server used by the API. Compose sets the host to `mailpit`. |
| `EMAIL_FROM` | From address used for enquiry emails. |
| `SALES_INBOX_EMAIL` | Recipient address used for enquiry emails. |

Compose binds its published ports to localhost. To avoid a host-port conflict, set `WEB_HOST_PORT`, `API_HOST_PORT`, `SMTP_HOST_PORT`, or `MAILPIT_UI_HOST_PORT` in `.env`. If changing the web port, also update `CORS_ORIGIN` to match the web app's origin.

## Tests and checks

Node.js and npm are required for checks outside Docker. Install dependencies in each package:

```sh
cd backend && npm ci --legacy-peer-deps
cd ../frontend && npm ci --legacy-peer-deps
```

Then run the checks from each package directory:

```sh
(cd backend && npm run lint && npm run typecheck && npm test)
(cd frontend && npm run lint && npm run typecheck && npm test)
```

The `lint` scripts currently run TypeScript checks; a separate ESLint configuration is not included.

## Structure

- `frontend/src/api/` centralizes requests to the local `/api`.
- `backend/src/routes/` handles HTTP; `services/` contains catalogue and enquiry logic; `providers/` adapts product and email systems.
- `backend/src/app.ts` accepts dependencies for tests. `backend/src/server.ts` selects the concrete providers for runtime.
- `frontend/src/styles/tokens.css` holds the shared visual tokens.

See [DECISIONS.md](./DECISIONS.md) for assumptions and trade-offs, and [AI_USAGE.md](./AI_USAGE.md) for AI tool usage notes.
