# VZ AI Editorial Engine

Cloudflare Worker that publishes bilingual editorial articles and a daily market report into the existing `vahid-editorial-admin` D1 CMS.

## Daily schedule

All cron expressions are UTC. Tehran is UTC+03:30:

| UTC | Tehran | Task |
|---|---:|---|
| `30 5 * * *` | 09:00 | Article 1 |
| `30 10 * * *` | 14:00 | Article 2 |
| `30 15 * * *` | 19:00 | BTC/ETH/BNB 4H market report |
| `30 16 * * *` | 20:00 | Article 3; first retries failed article slots |

The article target is three per Tehran calendar day. The engine deduplicates source URLs used by published AI articles in the preceding 24 hours, sorts RSS candidates by publication date, and retries AI JSON generation once. If fresh source material or valid model output is insufficient, it withholds publication instead of fabricating an article.

## Sources

- Cointelegraph RSS
- CoinDesk RSS
- CryptoSlate RSS
- The Block RSS
- Bitcoin Magazine RSS

RSS availability and editorial suitability can vary. Every generated article must retain source links and pass the minimum field/length checks in the Worker before publication.

## Bindings and secrets

- `AI`: Cloudflare Workers AI binding; model `@cf/google/gemma-4-26b-a4b-it`.
- `DB`: D1 database binding to `vahid-editorial-admin`.
- `EDITORIAL_RUN_KEY`: secret text used to authorize `POST /run`; never store its value in source control.

## Endpoints

- `GET /health`: service and configured daily limits.
- `GET /status`: current Tehran-day run counts by content type and status.
- `POST /run?kind=article|market`: manual run, requires `Authorization: Bearer <EDITORIAL_RUN_KEY>`.

## Deploy

```bash
npx wrangler deploy --config wrangler.toml
```

Configure the `EDITORIAL_RUN_KEY` secret separately before relying on manual runs. Cron triggers are declared in `wrangler.toml` and also configured on the deployed Worker.

## Website integration note

Published records are exposed by the existing admin Worker public content endpoint. The Astro site syncs those records at build time to generate bilingual static article routes, sitemap entries and `llms.txt`. A Pages preview deploy hook is required after each successful article publication so those static routes are rebuilt; the hook URL must be stored as a Worker secret and must never be committed here.
