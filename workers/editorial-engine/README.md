# VZ AI Editorial Engine

Cloudflare Worker that publishes bilingual editorial articles and a daily market report into the existing `vahid-editorial-admin` D1 CMS.

## Daily schedule (Asia/Tehran)

| UTC cron | Tehran | Task |
|---|---:|---|
| `30 5 * * *` | 09:00 | Article 1 |
| `30 10 * * *` | 14:00 | Article 2 |
| `30 15 * * *` | 19:00 | BTC/ETH/BNB 4H market report |
| `50 15 * * *` | 19:20 | Article 3; first retries failed article slots |

Target: three unique articles per Tehran calendar day. RSS candidates are sorted by publication date, and source URLs used by recent AI articles are excluded for 24 hours. AI JSON generation retries once. If there is not enough fresh source material or valid model output, publication is withheld instead of fabricating content.

## Sources

- Cointelegraph RSS
- CoinDesk RSS
- CryptoSlate RSS
- The Block RSS
- Bitcoin Magazine RSS

## Bindings and secrets

- `AI`: Cloudflare Workers AI binding; model `@cf/google/gemma-4-26b-a4b-it`.
- `DB`: D1 database binding to `vahid-editorial-admin`.
- `EDITORIAL_RUN_KEY`: secret used to authorize `POST /run`.
- `PAGES_DEPLOY_HOOK_URL`: optional secret; after an article is inserted and marked published, the Worker sends an HTTP POST to trigger the Cloudflare Pages preview build. Set this to a deploy hook configured for branch `feature/market-observatory-mvp1`. Never commit the URL or its token.

## Endpoints

- `GET /health`: service and configured daily limits.
- `GET /status`: current Tehran-day run counts by content type and status.
- `POST /run?kind=article|market`: manual run; requires `Authorization: Bearer <EDITORIAL_RUN_KEY>`.

## Deploy

```bash
npx wrangler deploy --config wrangler.toml
```

The Cron Triggers are declared in `wrangler.toml` and configured on the deployed Worker.

## Website integration

The existing admin Worker exposes published records to Astro. The Pages build syncs those records into bilingual static article routes, sitemap entries and `llms.txt`. The optional deploy hook rebuilds the preview after each successful article publication. Without `PAGES_DEPLOY_HOOK_URL`, CMS publishing still succeeds but the static website rebuild must be triggered separately.
