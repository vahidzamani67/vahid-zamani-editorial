# Vahid 3D Market Website — Implementation Status

Last verified: 2026-12-20

## Repository and release boundary

- Repository: `vahidzamani67/vahid-zamani-editorial`
- Active implementation branch: `feature/market-observatory-mvp1`
- Production branch: `main` — unchanged during this work.
- Pull request: not created; changes remain in preview until reviewed and merged.
- Primary Cloudflare Pages project: `vz`
- Canonical production hostname: `https://vz-byg.pages.dev`
- Custom domain zone: `vzamani1988.ir` is active in the same Cloudflare account; nameservers are `uma.ns.cloudflare.com` and `weston.ns.cloudflare.com`.
- Cloudflare Pages custom domain `www.vzamani1988.ir`: active; HTTPS homepage and Persian route verified HTTP 200.
- Apex `vzamani1988.ir`: attached to Pages and DNS CNAME points to `vz-byg.pages.dev`, but Cloudflare Pages domain verification remains pending; apex currently returns HTTP 522 and must not be treated as live yet.
- DNS CNAME records for apex and `www` were added in the `vzamani1988.ir` zone.
- Pages production build variable `SITE_URL=https://www.vzamani1988.ir` is configured for the next production build that uses the MVP1 canonical-origin code. Current production branch remains `main`; no merge or production code deployment was performed.
- Other Pages projects connected to the same repository: `vahid` and `vahid-zamani-editorial`. They are retained as fallback/legacy projects; no project was deleted.

## Verified implementation

- The bilingual Persian/English homepage and market hub are present.
- The Market Globe hero and TradingView market snapshot are included in the MVP1 preview.
- Market reports render in the homepage with expandable analysis and TradingView chart links/widgets.
- ISO timestamps in market reports are rendered in Persian/English locale using Tehran time; stored CMS data was not rewritten.
- Canonical URLs, Open Graph defaults, Person/WebSite/Article structured data, and sitemap URLs now use the configured site origin. Default origin is `https://vz-byg.pages.dev`; a future custom origin can be set with the Pages build variable `SITE_URL`.
- All non-`main` Cloudflare Pages builds automatically emit `noindex, nofollow`; explicit noindex routes remain noindexed.
- `robots.txt` points to `https://vz-byg.pages.dev/sitemap.xml`.

## Latest verified preview

- Preview alias: `https://feature-market-observatory-m.vz-byg.pages.dev`
- Build command: `npm run build`
- Cloudflare Pages build and deployment: successful for the MVP1 branch.
- Verified HTTP 200: Persian homepage, English homepage, root redirect, and a Persian article route.
- Verified preview SEO: `noindex, nofollow`, canonical URLs point to `vz-byg.pages.dev`, language alternates are present, Open Graph image and JSON-LD use the canonical host.
- Verified `robots.txt` and `sitemap.xml` return HTTP 200 and use the canonical host.
- Verified report timestamp rendering: e.g. `2026-12-19T15:30:42.710Z` displays as `۲۸ آذر ۱۴۰۵، ۱۹:۰۰ به وقت تهران`.
- Browser responsive checks at 360, 390, 768, 1024 and 1440 px found no horizontal overflow.
- Keyboard activation with Enter worked for the main Markets navigation, an interactive market node, and the TradingView load button.
- Reduced-motion emulation hid the WebGL canvas, retained the static fallback, and disabled the portrait animation.
- Simulated WebGL unavailability retained the static fallback and set the expected unavailable state.
- The TradingView widget loaded successfully after keyboard activation.
- Browser check reported zero console errors and zero failed resource requests.
- Screenshot-level visual review at all target widths remains pending.

## Runtime and content checks

- Editorial Worker `vz-ai-editorial-engine`: health endpoint returned HTTP 200.
- D1 database: connected; CMS/editorial tables are queryable.
- Worker cron configuration includes 09:00, 14:00, 19:00 and 19:20 Tehran slots.
- The morning editorial run for 2026-12-20 was recorded as successful. The 19:20 retry slot had not yet occurred at the time of this audit.
- Searches of published article and market-report bodies found no `2016` date string; no database rows were modified.
- Content QA item: the legacy Bitcoin explainer contains apparent historical typos (including `192009` and a Genesis Block year of `2022`); review and correct that article before production release.

## Remaining work

1. Review the legacy Bitcoin explainer and verify its historical claims.
2. Verify the 19:20 Tehran retry slot after it runs.
3. Complete screenshot-level visual review at the required responsive widths.
4. Review the branch against `main`, then create a draft PR when ready; do not merge without approval.
5. Resolve apex domain validation/HTTP 522; `www.vzamani1988.ir` is the verified live hostname.
6. Merge the reviewed MVP1 branch only after approval so the production build uses the configured `SITE_URL` and canonical metadata.
7. Consolidate duplicate Pages projects only after confirming the primary project and fallback-retention requirements.


## Change record

- `fix: localize editorial timestamps to Tehran time`
- `fix: use the primary Pages hostname as canonical site URL`
- `fix: noindex preview deployments and centralize site metadata`
- `fix: generate sitemap from the configured canonical host`
- `fix: point robots sitemap to the primary Pages hostname`
- `fix: align article metadata with the canonical host`
- `fix: noindex preview root and update canonical URL`
- `docs: record canonical Pages hostname and custom-domain status`
- `docs: record verified MVP1 implementation status`
