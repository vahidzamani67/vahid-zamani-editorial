# CMS Implementation Audit Addendum — 27 December 2026

This addendum supersedes the earlier access blocker in section 11 of `PERSIAN-FIRST-ANALYSIS-CMS.md`. The admin Worker and D1 schema have now been retrieved/read through the correct Cloudflare MCP account. The deployed Worker source snapshot is being added to GitHub separately in PR #77; this does not change the live Worker.

## Verified live admin Worker
- Deployed script: `vahid-editorial-admin`; current source snapshot is in `workers/admin-cms/worker.js` on PR #77.
- Runtime environment references in the admin Worker source: `DB` and `ADMIN_SETUP_KEY`. It does not currently call `env.AI` and has no translation endpoint.
- Personal-analysis UI fields are exactly `personal_fa`, `personal_en`, and `chart_image`.
- The analysis save handler writes `title_fa/title_en`, `excerpt_fa/excerpt_en`, and `body_fa/body_en`. Server-side publish validation requires both `body_fa` and `body_en` plus a valid HTTPS chart image.
- The admin Worker uses cookie-backed sessions and an admin login/recovery flow. Do not alter auth/session code as part of the editor change unless separately reviewed.
- The D1 database `vahid-editorial-admin` was inspected read-only. `articles` has legacy fa/en columns; there is no translations table. Auth tables include `admin_users`, `admin_sessions`, `admin_recovery_tokens`, `admin_recovery_attempts`, and `admin_audit_log`. `ai_editorial_runs` is shared with the scheduled editorial Worker.
- No D1 migration, Worker upload, Worker version deployment, or production data write was performed.

## Existing AI capability and cost gate
- Separate Worker `vz-ai-editorial-engine` has an AI binding and uses `@cf/google/gemma-4-26b-a4b-it` via `env.AI.run()`. It shares the admin D1 database.
- Its current HTTP surface includes `/health`, `/status`, and `/run` (the latter protected by `EDITORIAL_RUN_KEY`). It does not expose a translation route.
- Cloudflare documents Gemma 4 as supporting 35+ languages out of the box and pre-training across 140+ languages, but Persian-to-English/Arabic/Turkish financial translation quality has not been benchmarked for this site's terminology and trading levels.
- Cloudflare Workers AI currently has a 10,000-Neuron daily free allocation. On Workers Paid, usage beyond that allocation is billed at $0.011 per 1,000 Neurons. The Gemma 4 model page also lists $0.10 per million input tokens and $0.30 per million output tokens. The existing scheduled editorial workload shares the account's AI usage.
- No translation inference was run. No provider, binding, or paid service was enabled. Before activation, determine the account's plan and current daily AI consumption, estimate per-analysis usage, and enforce a hard budget; if a no-charge guarantee cannot be made, obtain explicit user approval.
- Official references: https://developers.cloudflare.com/workers-ai/platform/pricing/ and https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/

## Rich-text safety
- The admin Worker `clean()` helper currently trims and length-limits strings; it does not sanitize HTML.
- The public article renderer uses a custom Markdown/block renderer and validates HTTPS links. The CMS must not store arbitrary raw HTML or event-handler attributes.
- Implement the toolbar as safe Markdown or a structured block schema, then render only through the allowlisted public renderer. Extend inline formatting deliberately (bold/italic/underline/code) and add tests for links and hostile HTML.

## Publication-to-static-route lifecycle
- `scripts/sync-admin-content.mjs` fetches the public API during Astro `prebuild` and generates static article detail files under `src/pages/fa/articles/` and `src/pages/en/articles/`.
- `src/pages/[lang]/articles/[slug].astro` uses `getStaticPaths()` from the local content collection; article detail routes are generated at build time.
- The deployed admin Worker has no Pages deploy-hook call or deploy-hook environment reference. The current Worker source only writes D1 records. Therefore a newly published article can appear in live API-backed homepage/archive views before its static detail route is rebuilt. The current route check only confirms that an already-built article slug is available; it does not prove a new slug is generated immediately.
- Before shipping the Persian-first workflow, choose and test a safe publication-to-build trigger. Do not silently add a GitHub token or a production deploy hook; preserve the current Pages production-branch safeguards.

## Next implementation sequence
1. Review/merge the source-control-only PR #77 so the live admin Worker is versioned.
2. Add and test an additive D1 translation migration on a non-production database copy.
3. Implement a Persian-first save path that persists the source independently of translation success, plus per-language status and manual-edit locks.
4. Add the rich-text toolbar and safe Markdown/block renderer with tests.
5. Benchmark the existing Gemma 4 model on representative financial analysis text and exact numeric invariants; do not activate usage until the cost guard is approved.
6. Implement and verify the static-route rebuild trigger, then test the full flow in a preview environment before any production Worker deployment.