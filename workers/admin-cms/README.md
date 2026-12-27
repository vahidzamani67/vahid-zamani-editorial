# Vahid Editorial Admin Worker

Source snapshot retrieved read-only from the deployed Cloudflare Worker `vahid-editorial-admin` on 27 December 2026.

**This directory is source control only.** The current deployment was not changed by creating this snapshot. Review and test changes before uploading a new Worker version or deploying.

## Runtime
- Entry point: `worker.js`.
- Compatibility date: `2026-12-17`.
- D1 binding: `DB` → database `vahid-editorial-admin`.
- Secret binding: `ADMIN_SETUP_KEY` (required only for the one-time initial admin setup flow). The secret value is not in this repository. Never commit it.
- The admin Worker source does not currently call Workers AI and does not expose a translation endpoint.
- The separate `vz-ai-editorial-engine` Worker has a Workers AI binding and a D1 binding to the same database. It currently exposes `/health`, `/status`, and an authenticated `/run` endpoint for scheduled editorial generation; it does not expose a translation endpoint.

## Current CMS behavior
- Admin login/session, recovery, content listing, create/update/delete, and public published-content endpoints live in this Worker.
- Personal analysis (`category=analysis`) currently uses `personal_fa`, `personal_en`, and `chart_image` form fields.
- The save handler writes `title_fa/title_en`, `excerpt_fa/excerpt_en`, and `body_fa/body_en`; publication currently requires both Persian and English body text plus an HTTPS chart image.
- The D1 `articles` table currently has only the legacy `fa` and `en` columns. There is no translations table yet.
- `clean()` currently trims and length-limits strings; it does not sanitize HTML. Do not start storing raw HTML. Prefer safe Markdown or a structured block schema and keep the public renderer escaped.

## Deployment and safety
- Preserve the existing D1 binding and `ADMIN_SETUP_KEY` secret when preparing a deployment.
- Do not apply D1 migrations to the production database until they have been reviewed and tested against a non-production copy.
- Do not deploy directly to the production Worker from this snapshot branch.
- The Astro site generates article detail routes during its build using `scripts/sync-admin-content.mjs` and `src/pages/[lang]/articles/[slug].astro`. The current admin Worker has no Pages deploy-hook call, so publication-to-static-route refresh needs a separately tested solution.
- Any translation provider must be evaluated for language quality, privacy, quota, and cost before enabling it. No paid usage is authorized by this source snapshot.

## D1 schema baseline
The live `articles` table currently contains the legacy Persian/English fields and publication metadata. Admin auth tables include `admin_users`, `admin_sessions`, `admin_recovery_tokens`, `admin_recovery_attempts`, and `admin_audit_log`. The scheduled AI Worker also uses `ai_editorial_runs`. The live schema was inspected read-only; no D1 changes were made.