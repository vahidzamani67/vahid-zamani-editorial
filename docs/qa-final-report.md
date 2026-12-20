# Final Production QA — 2026-12-20

Target: `https://www.vzamani1988.ir`  
Environment: live Cloudflare Pages production deployment, not preview.

## Route, SEO and sitemap checks

| Check | Result |
|---|---|
| Persian homepage | PASS — HTTP 200 |
| English homepage | PASS — HTTP 200 |
| Persian market page | PASS — HTTP 200 |
| Persian Bitcoin explainer | PASS — HTTP 200 |
| English Bitcoin explainer | PASS — HTTP 200 |
| Apex and www homepage | PASS — HTTP 200 |
| robots.txt | PASS — HTTP 200, sitemap points to canonical host |
| sitemap.xml | PASS — 16/16 URLs returned HTTP 200 |
| Internal homepage links | PASS — 9/9 unique routes returned HTTP 200 |
| Canonical / OG / language alternates | PASS — www production origin |
| Production robots metadata | PASS — index, follow |
| Root locale handling | PASS — root HTML immediately redirects to /fa/ |

## Visual and responsive checks

- Desktop screenshot reviewed at 1440×1000.
- Mobile screenshot reviewed at 390×844.
- No horizontal overflow at either viewport.
- Main hero image loads and the hero heading/CTA remain legible and in bounds.
- No primary content clipping was observed.
- Mobile navigation opens and closes correctly.
- Earlier responsive QA also covered 360, 768 and 1024 px.

## Interaction and accessibility checks

- Market Globe category node activates using Enter.
- Mobile menu exposes its links and updates `aria-expanded`.
- Market report accordion expands and updates `aria-expanded`.
- TradingView ticker and chart embeds load after the user presses the load control.
- Mobile layout remains overflow-free after TradingView loading.
- With `prefers-reduced-motion: reduce`, the WebGL canvas is hidden and the static pixel-portrait fallback remains visible.
- With WebGL context creation deliberately blocked, the static fallback remains visible.
- No failed network requests were captured.
- A non-blocking permissions-policy warning originates from a third-party TradingView embed script; embeds still load.

## Editorial automation

- Worker health and status endpoints returned HTTP 200.
- Latest 09:00 Tehran article run on 2026-12-20 is published.
- Daily usage at QA time: one published article; limits are three articles and one market report.
- Live Worker configuration confirms cron slots at 09:00, 14:00, 19:00 and 19:20 Tehran.
- The 14:00 and 19:20 slots on 2026-12-20 were still in the future at QA time and are therefore pending, not passed.
- A 2026-12-19 14:00 run had failed due to invalid AI JSON. Current Worker code retries AI generation once and the 19:20 slot retries same-day failed article slots before publishing the third article.

## Overall

**Website release QA: PASS.**  
**Editorial automation: PARTIAL — morning run and health checks pass; today's 14:00 and 19:20 scheduled runs remain to be verified.**
