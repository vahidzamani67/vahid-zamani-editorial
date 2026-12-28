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
- `DB`: D1 database binding to `vahid-editorial-admin`.
- `IMAGE_BUCKET`: R2 bucket binding (`vz-editorial-images`) for generated editorial covers.
- `IMAGE_PUBLIC_BASE_URL`: HTTPS origin of this Worker (for example `https://vz-ai-editorial-engine.<workers-subdomain>.workers.dev`); configure it as a Worker variable before the next scheduled article run.
- `EDITORIAL_RUN_KEY`: secret used to authorize `POST /run`.
- `PAGES_DEPLOY_HOOK_URL`: optional secret; after an article is inserted and marked published, the Worker sends an HTTP POST to trigger the Cloudflare Pages preview build. Set this to a deploy hook configured for branch `feature/market-observatory-mvp1`. Never commit the URL or its token.

## Dedicated AI editorial covers

Every newly generated article must select one exact lead URL from the supplied RSS candidates and cite that URL in its body. The image prompt is derived from that selected lead story. The Worker generates a cover with FLUX.1 schnell, validates JPEG/PNG bytes, stores the object in R2, and writes the Worker `/image/...` URL into `articles.cover_image`. It no longer borrows an image from another RSS item or uses a generic fallback. If AI generation, R2 storage, or public-origin configuration is missing, publication is withheld and the run is marked failed.

One-time infrastructure setup (requires an authorized Cloudflare account):

```bash
npx wrangler r2 bucket create vz-editorial-images
npx wrangler deploy --config wrangler.toml
```

Then set the Worker variable `IMAGE_PUBLIC_BASE_URL` to the HTTPS `workers.dev` origin shown for `vz-ai-editorial-engine` in Cloudflare. Do not include a path, query, or trailing route. Confirm `GET /health`, then run one authorized manual article test before relying on the cron schedule. The bucket binding is declared in `wrangler.toml`; the bucket itself must exist first.

Existing published article covers are not rewritten. New articles are fail-closed until all image infrastructure is configured.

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
