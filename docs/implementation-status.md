# Vahid 3D Market Website — Implementation Status

Last verified: 2026-12-20 (production QA)

## Repository and release status

- Repository: `vahidzamani67/vahid-zamani-editorial`
- Production branch: `main`
- Release pull request: [#3 — Release Market Observatory MVP1](https://github.com/vahidzamani67/vahid-zamani-editorial/pull/3) — merged.
- Current production commit: `8775cdfe4dbb55e741668fb6cf6d3d61379eb3a2`
- Primary Cloudflare Pages project: `vz`
- Production branch configured on Pages: `main`
- Canonical production hostname: `https://www.vzamani1988.ir`
- Both `www.vzamani1988.ir` and apex `vzamani1988.ir` are active Pages custom domains.
- Pages production build variable: `SITE_URL=https://www.vzamani1988.ir`.
- Other Pages projects (`vahid` and `vahid-zamani-editorial`) remain as legacy/fallback projects; no project was deleted.

## Released implementation

- Bilingual Persian/English Market Observatory homepage.
- Market Globe hero with WebGL and a static fallback.
- TradingView market snapshot with explicit user-triggered loading.
- Expandable BTC/ETH/BNB market reports and article journal.
- Tehran-localized editorial timestamps.
- Canonical URLs, Open Graph metadata, Person/WebSite/Article structured data, language alternates and sitemap use the configured production origin.
- Preview deployments remain noindexed; production `main` is indexable.
- `robots.txt` points to `https://www.vzamani1988.ir/sitemap.xml`.

## Final production QA — 2026-12-20

- Latest Cloudflare Pages production deployment: `0863d354-ac89-4b0c-995e-523dccb7e6c8` — build and deploy stages successful.
- Verified HTTP 200: Persian homepage, English homepage, market page, bilingual Bitcoin explainer, both custom-domain homepage hostnames, robots.txt and sitemap.xml.
- Root hostname serves the Persian locale redirect document (`meta refresh` to `/fa/`) and canonicalizes to the Persian homepage.
- Sitemap contains 16 URLs; all 16 returned HTTP 200 in the live check.
- Nine unique internal homepage navigation targets returned HTTP 200.
- Canonical URL, Open Graph URL and language alternates point to the `www` production hostname; production robots metadata is `index, follow`.
- Live responsive browser checks at 390×844 and 1440×1000 found no horizontal overflow or clipped primary content. Earlier QA also covered 360, 768 and 1024 px.
- Desktop and mobile screenshots were visually reviewed; hero composition, portrait/globe, heading hierarchy, navigation and CTA placement were intact.
- Mobile menu opened and closed; market-globe node activated with Enter; market report expanded; TradingView widgets loaded after explicit user action.
- Mobile page remained overflow-free after TradingView widgets loaded.
- Reduced-motion mode hides the WebGL canvas and keeps the static pixel-portrait fallback visible; motion durations are reduced to near zero.
- Simulated WebGL failure also retained the static fallback.
- No failed network requests were captured. The browser did report a third-party TradingView script permissions-policy warning (`unload is not allowed`); the widgets still loaded and the warning did not block site functionality.

## CMS and editorial engine

- Editorial Worker `vz-ai-editorial-engine` health endpoint: HTTP 200.
- Editorial status endpoint: HTTP 200.
- D1 database and public CMS feed are reachable.
- Latest run on 2026-12-20: morning article slot published successfully; today's count at QA time was one published article against the daily limit of three.
- Active Worker deployment has 100% traffic and the following Tehran schedule: 09:00 article, 14:00 article, 19:00 market report, 19:20 article/retry.
- The 19:20 Tehran slot on 2026-12-20 had not occurred at QA time; it remains pending and must be checked after it runs.
- A previous 2026-12-19 14:00 article attempt failed because the AI returned invalid JSON. The current Worker includes one AI-generation retry and a 19:20 same-day retry of failed article slots. Today's 14:00 and 19:20 executions are not yet verified.
- Legacy Bitcoin explainer corrected in both languages:
  - Whitepaper announcement: October 31, 2008.
  - Genesis Block: January 3, 2009.
  - Genesis Block coinbase reward: 50 BTC, not spendable.
  - Persian and English copy rewritten; historical sources linked.

## Remaining operational follow-up

1. Verify today's 14:00 article run and 19:20 retry/article run after their scheduled execution.
2. If a scheduled run fails, inspect its D1 error and Worker logs before changing retry behavior.
3. Review and consolidate duplicate Pages projects only after confirming which legacy projects should remain.

## Change record

- `fix: localize editorial timestamps to Tehran time`
- `fix: use the primary Pages hostname as canonical site URL`
- `fix: noindex preview deployments and centralize site metadata`
- `fix: generate sitemap from the configured canonical host`
- `fix: point robots sitemap to the production hostname`
- `fix: align article metadata with the canonical host`
- `docs: record custom-domain connection and DNS status`
- `merge: incorporate latest main while preserving Market Observatory implementation`
- `Release Market Observatory MVP1`
- `content: correct and rewrite bilingual Bitcoin explainer`
- `docs: record final production QA results`
