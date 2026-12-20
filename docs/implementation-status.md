# Vahid 3D Market Website — Implementation Status

Last verified: 2026-12-20 (production release)

## Repository and release status

- Repository: `vahidzamani67/vahid-zamani-editorial`
- Production branch: `main`
- Release pull request: [#3 — Release Market Observatory MVP1](https://github.com/vahidzamani67/vahid-zamani-editorial/pull/3) — merged.
- Production commit: `357732cb8e96da84cbcccd5f2c3d3c68a9214397`
- Primary Cloudflare Pages project: `vz`
- Production branch configured on Pages: `main`
- Canonical production hostname: `https://www.vzamani1988.ir`
- Both `www.vzamani1988.ir` and apex `vzamani1988.ir` are active Pages custom domains and returned HTTP 200 on the Persian homepage during release verification.
- Pages production build variable: `SITE_URL=https://www.vzamani1988.ir`.
- Other Pages projects connected to this repository (`vahid` and `vahid-zamani-editorial`) are retained as legacy/fallback projects; no project was deleted.

## Released implementation

- Bilingual Persian/English Market Observatory homepage.
- Market Globe hero with a static fallback and reduced-motion handling.
- TradingView market snapshot with explicit user-triggered loading.
- Expandable BTC/ETH/BNB market reports and article journal.
- Tehran-localized editorial timestamps.
- Canonical URLs, Open Graph metadata, Person/WebSite/Article structured data, language alternates and sitemap use the configured production origin.
- Preview deployments remain noindexed; production `main` is indexable.
- `robots.txt` now points to the production sitemap: `https://www.vzamani1988.ir/sitemap.xml`.

## Production verification

- Cloudflare Pages production deployment: successful.
- Deployment ID: `a8b63fd2-392f-4fed-b589-baf8d17bc53d`.
- Verified HTTP 200: Persian homepage, English homepage, apex Persian homepage and `www` Persian homepage.
- Verified canonical URL and Open Graph URL resolve to `https://www.vzamani1988.ir`.
- Verified robots metadata: `index, follow`.
- Preview build for the final merged tree also completed successfully.
- Responsive browser checks at 360, 390, 768, 1024 and 1440 px found no horizontal overflow.
- Keyboard activation, reduced-motion behavior, WebGL fallback and TradingView loading were checked.
- Screenshot-level visual inspection remains a follow-up item; browser behavior checks passed.

## CMS and editorial content

- Editorial Worker `vz-ai-editorial-engine`: health endpoint returned HTTP 200.
- D1 database and public CMS feed are reachable.
- Legacy Bitcoin explainer was corrected in both languages:
  - Whitepaper announcement: October 31, 2008.
  - Genesis Block: January 3, 2009.
  - The Genesis Block coinbase reward is described accurately as 50 BTC and not spendable.
  - Persian text was rewritten to remove corrupted translations and inaccurate technical descriptions.
- Sources are linked in the article: Satoshi's original mailing-list announcement, the Bitcoin whitepaper and the Genesis Block explorer.
- The morning editorial run for 2026-12-20 was successful.
- The 19:20 Tehran retry slot had not yet occurred at the time of this release audit.

## Remaining follow-up

1. Verify the 19:20 Tehran editorial retry slot after it runs.
2. Complete screenshot-level visual inspection at the target desktop and mobile widths.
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
