# AI usage

## Tools

- Claude Code helped create `AGENTS.md` and `SPEC.md`.
- Copilot in VS Code was used to build and test the app from those instructions.

## Instructions and plan

Claude Code created `AGENTS.md` and `SPEC.md`. `SPEC.md` was the plan and build-order reference used to direct implementation.

The agent instruction files are `AGENTS.md` and `.github/copilot-instructions.md`. They are present in the workspace; Git currently reports them as untracked, so include them in the repository commit before submitting.

## Prompts that shaped the work

- Build a product catalogue foundation that can scale beyond a PoC.
- Use `models/` rather than `domain/` for product and error types.
- Wire the product cache TTL through environment configuration.
- Add shimmer loading, rename the app “Let's Commerce,” and make enquiry a closable popup.

## Mistakes caught

- The cache setting was initially missing from the environment configuration. The user caught this and asked for `CACHE_TTL_SECONDS`; it was added to `.env.example` and wired into the server configuration.
- A test selected the loading skeleton instead of the empty state. The failing test led to a more specific assertion.

## Time spent

Approximate total: 2 hours. The split is approximate.

- Planning: 30 minutes
- Building: 45 minutes
- Testing: 20 minutes
- Reviewing: 30 minutes
