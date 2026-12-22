# Uprooters Club (repo: BizzingPath) — standing rules for every Claude Code session

- BUILD.md is the source of truth. Read it before any work; re-read the relevant section before each phase.
- Work one phase at a time (BUILD.md §13). End every phase with a summary and a stop.
- Content is data. Never put lesson text in components. Never hand-edit `content/` — regenerate it with `scripts/convert-docs.ts`.
- Never rewrite, shorten or invent lesson content in `docs/`. Flag problems in `content/_report.md`.
- Privacy (BUILD.md §9) is non-negotiable: no visa/immigration status, religion, caste, health, age or family plans collected; audio deleted after scoring; outfit photos never stored; transcripts deleted after 30 days unless saved; no free text in analytics or logs.
- No legal, immigration, tax or medical advice from any AI surface. Redirect to HR or an attorney.
- Never judge the user's culture. Say "how it's read here", never "wrong".
- Model IDs, prices and keys come from env vars. Never hard-code them.
- Ask before adding any paid service or any dependency not in BUILD.md §3.
- Tests: Vitest for logic (placement, mastery, schemas, scoring JSON), Playwright e2e at 390px and 1280px. Keep the §14 acceptance tests green.
- Commit small, with clear messages. Never commit secrets or `.env` files.
