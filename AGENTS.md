# AGENTS.md — Instructions for AI coding agents

This repo is a take-home challenge: a **product catalogue PoC** (search, browse, enquire).
Read `SPEC.md` before doing anything. It is the source of truth for scope, API and assumptions.
The human owner reviews and must be able to defend every line, so favour **small, readable, explainable** code.

## Working agreement
1. **Plan first.** Before each slice, state in 3-6 lines what you will build and which files you will touch. Wait for approval if the plan deviates from `SPEC.md`.
2. **One slice at a time**, in the order given in `SPEC.md` ("Build order"). Do not start the next slice unprompted.
3. **After each slice**: run lint, type-check and tests; list the files changed; flag anything uncertain or any assumption you made. Do not claim something works unless you ran it.
4. **No scope creep.** Do not add features, auth, databases, pagination, state libraries or abstractions that `SPEC.md` does not call for. Prefer deleting code over adding it.
5. **Ask before adding a dependency.** Justify it in one sentence. Prefer the standard library and the dependencies already listed in `SPEC.md`.
6. If the spec is ambiguous, pick the simplest reasonable option, **write it down in `DECISIONS.md`**, and continue. Do not stop to ask about minor gaps.

## Architecture rules (non-negotiable)
- The **client never calls the Fake Store API**. All product data goes through our backend (`/api/*`).
- Backend layering: `routes -> services -> providers`. Routes handle HTTP only; services hold logic; providers talk to external systems.
- External systems sit behind interfaces: `ProductProvider` (data source) and `EmailSender` (email). Concrete classes are injected in one composition root (`createApp(deps)`) so tests can pass fakes.
- Product data source, look and feel, and email provider are all expected to change. Keep them swappable. Keep design tokens (colours, spacing, fonts) in one CSS variables file in the frontend.
- Infrastructure, if any, must be AWS-compatible (plain Docker images are fine).

## Code standards
- TypeScript everywhere, `strict: true`. No `any` unless commented with a reason.
- Validate all external input with **zod** (request bodies, query strings, and the shape of Fake Store responses at the provider boundary).
- Consistent error shape from the API: `{ "error": { "code": string, "message": string } }`. Never leak stack traces.
- Handle upstream failure (timeout, non-200, bad JSON) explicitly: return 502 with a clear code.
- Security basics: `helmet`, restricted CORS via env, request body size limit, rate-limit the enquiry endpoint, escape or avoid HTML in emails (send plain text), no secrets in git, `.env.example` only.
- Frontend: handle loading, empty and error states on every data view. Accessible basics: semantic HTML, labels on inputs, alt text, keyboard-usable buttons and links.
- Naming and structure should be boring and consistent. Small files, small functions, comments only where the *why* is not obvious.

## Testing rules
- Backend: Vitest + Supertest. Cover each endpoint's happy path plus the key failure paths (invalid input, unknown product, upstream failure, email failure). Use a fake `ProductProvider` and fake `EmailSender`; no network calls in tests.
- Frontend: Vitest + React Testing Library for the critical path only (home featured list, search, enquiry form validation + thank-you). Mock the API client.
- A test must be able to fail. No assertion-free tests, no snapshot-only tests.

## Runtime requirements
- `docker compose up` (after copying `.env.example` to `.env`) must start web, API and a local mail catcher (Mailpit). No paid services or accounts.
- A reviewer must be able to run it in under 10 minutes using only the README.

## Documents you must keep accurate
- `README.md`: stack choice and why, one-command run, env vars, how to run tests, where to see the enquiry email (Mailpit UI).
- `DECISIONS.md`: assumptions, dropped/simplified requirements with reasons, how the design grows beyond the PoC, what next with another day.
- **Do NOT write `AI_USAGE.md` or the "AI got something wrong" section.** The owner writes those from real experience. You may write a draft of the tool/model list only if asked.
- Do not invent facts about time spent, prompts used, or mistakes made.

## Definition of done (per slice)
Types pass, lint passes, tests pass, behaviour matches `SPEC.md`, no dead code, no TODOs left silently, docs updated.
