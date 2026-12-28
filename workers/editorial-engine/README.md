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

- `AI`: Cloudflare Workers AI binding; text model `@cf/google/gemma-4-26b-a4b-it` and image model `@cf/black-forest-labs/flux-1-schnell`.
- `DB`: D1 database binding to `vahid-editorial-admin`; stores article records and generated image BLOBs.
- `IMAGE_PUBLIC_BASE_URL`: optional HTTPS Worker origin override. Defaults to the verified `https://vz-ai-editorial-engine.nova-e33e2a.workers.dev` origin.
- `EDITORIAL_RUN_KEY`: secret used to authorize `POST /run`.
- `PAGES_DEPLOY_HOOK_URL`: optional secret; after an article is inserted and marked published, the Worker sends an HTTP POST to trigger the Cloudflare Pages preview build. Set this to a deploy hook configured for branch `feature/market-observatory-mvp1`. Never commit the URL or its token.

## Dedicated AI editorial covers (no R2)

Every new article selects one exact lead URL from the supplied RSS candidates and cites that URL in its body. The image prompt is derived from that selected lead story. The Worker generates a cover with FLUX.1 schnell (8 steps), validates JPEG/PNG bytes and stores the image as a BLOB in the already-bound D1 database. The image is served through the Worker `/image/...` route and its public URL is written to `articles.cover_image`. No R2 bucket, external image host, or paid storage service is required. Images are limited to 1.9 MB to remain below D1's 2 MB per-value limit. If AI generation or D1 storage fails, publication is withheld.

Cloudflare's published Workers AI free allocation is 10,000 neurons/day; FLUX.1 schnell is 9.6 neurons/step, so an 8-step image uses about 81.6 neurons (4.8 for the 512x512 tile plus 8 × 9.6 per step). Three daily covers use about 244.8 neurons, excluding the existing text-generation workload. D1's Free tier includes 5 GB of account storage, 100,000 rows written/day, and no data-egress charge; the per-value BLOB limit is 2 MB. Usage remains subject to the account's shared free-tier limits.

Existing published article covers are not rewritten. New articles remain fail-closed if image generation or storage fails.

## Endpoints

- `GET /health`: service and configured daily limits.
- `GET /status`: current Tehran-day run counts by content type and status.
- `GET /image/<key>`: serves a validated generated image from D1.
- `POST /run?kind=article|market`: manual run; requires `Authorization: Bearer <EDITORIAL_RUN_KEY>`.

## Deploy

```bash
npx wrangler deploy --config wrangler.toml
```

The Cron Triggers are declared in `wrangler.toml` and configured on the deployed Worker.

## Website integration

The existing admin Worker exposes published records to Astro. The Pages build syncs those records into bilingual static article routes, sitemap entries and `llms.txt`. The optional deploy hook rebuilds the preview after each successful article publication. Without `PAGES_DEPLOY_HOOK_URL`, CMS publishing still succeeds but the static website rebuild must be triggered separately.
