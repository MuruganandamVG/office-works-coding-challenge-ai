# Copilot instructions: Product Catalogue PoC

Full rules are in `AGENTS.md` and the scope/API in `SPEC.md`. Read both before changing anything. The essentials are repeated here so they always apply.

## Project
Monorepo: `backend/` (Node + TypeScript, Express, zod) and `frontend/` (React + TypeScript, Vite). Product data comes from the Fake Store API, always through our backend. Enquiries are emailed via SMTP (Mailpit locally).

## Architecture rules
- The React client must **never** call the Fake Store API. Only `frontend/src/api/client.ts` makes network calls, and only to our `/api`.
- Backend layering: `routes` (HTTP only) -> `services` (logic) -> `providers` (external systems).
- Product data and email sit behind interfaces: `ProductProvider` and `EmailSender`. Add new data sources or email providers as new classes. Do not edit services or routes for that.
- Concrete implementations are chosen in one place: `backend/src/server.ts`. Everything else receives dependencies (see `createApp(deps)`).
- All colours, fonts and spacing live in `frontend/src/styles/tokens.css`. No hard-coded style values in components.

## Code standards
- TypeScript `strict`. No `any` without a comment explaining why.
- Validate all external input with zod (request bodies, query strings, upstream responses).
- API errors always use `{ "error": { "code": string, "message": string } }`. Never leak stack traces.
- Frontend views must handle loading, empty and error states. Keep inputs labelled and links/buttons keyboard-usable.
- No secrets in git. New config goes in `.env.example` and `backend/src/config.ts`.
- Do not add dependencies, features, auth, databases or pagination unless asked. Prefer the smallest change.

## Testing
- Backend: Vitest + Supertest with fake provider and fake email sender. No real network in tests.
- Frontend: Vitest + React Testing Library with the API client mocked.
- Every change needs a test that can fail. Run before finishing:
  - `cd backend && npm run typecheck && npm test`
  - `cd frontend && npm run typecheck && npm test`

## How to work
1. Briefly state your plan and the files you will touch.
2. Make one small change at a time.
3. Run the commands above and report the results honestly. Do not say something works unless you ran it.
4. Flag assumptions and anything uncertain.
5. Do not write `AI_USAGE.md`, invent prompts, or make claims about time spent. The owner writes those.
