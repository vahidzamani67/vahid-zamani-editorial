# Static Build Performance Baseline — 27 December 2026

Measured from the GitHub Actions Astro build for the current main-equivalent source. The build branch changed CI/reporting only; it did not change site runtime code. The metrics reporter counts external JS/CSS files and inline `<script>` / `<style>` blocks in language homepages.

## Whole-site output

| Metric | Measured value |
| --- | ---: |
| Output size | 8,476.3 KiB (about 8.28 MiB) |
| Files | 153 |
| JavaScript | 18.0 KiB raw / 7.4 KiB gzip across external files |
| CSS | 198.9 KiB raw / 38.2 KiB gzip across external files |
| HTML | 112 files / 3,239.4 KiB raw |
| Local images | 3 files / 12.8 KiB raw |
| Fonts | 10 files / 152.5 KiB raw |

## Homepage payload

| Route | HTML raw | External JS gzip | Inline JS raw / gzip | External CSS gzip | Inline CSS raw / gzip |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/fa/` | 52.3 KiB | 3.5 KiB (1 file) | 14.6 / 5.8 KiB | 12.4 KiB (2 files) | 0 / 0 KiB |
| `/en/` | 46.0 KiB | 3.5 KiB (1 file) | 14.6 / 5.8 KiB | 12.4 KiB (2 files) | 0 / 0 KiB |

Combined homepage JS is approximately 9.3 KiB gzip (external plus inline). Homepage CSS is approximately 12.4 KiB gzip external. Inline style attributes are not included in this report.

## Large non-landing assets to track separately
- `vip/index.html` is approximately 846.8 KiB raw. Preview inspection found an inline Three.js r160 library of approximately 670 KiB plus large inline styles. This is a separate VIP performance issue, not a landing-page baseline.
- Academy audio files account for several of the largest individual output assets. They should remain page-scoped and must not be preloaded by the landing page.

## Measurement limitations
- These are static build sizes, not network transfer sizes or browser performance metrics.
- Gzip sizes are computed with Node zlib at level 9; Cloudflare's actual Brotli/gzip response may differ.
- LCP, INP, CLS, image decode cost, font swap behavior, inline style attributes, and real-user Core Web Vitals were not measured.
- Remote image/CDN assets are not counted in the local `dist` image total.

## Design budgets derived from this baseline
- New landing total JS target: <= 40 KiB gzip, with <= 30 KiB incremental over the current 9.3 KiB baseline.
- New landing total CSS target: <= 32 KiB gzip, with <= 20 KiB incremental over the current 12.4 KiB baseline.
- Initial hero visual asset <= 250 KB; static fallback <= 150 KB; each added WOFF2 <= 100 KB.
- Mobile p75 targets: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1. These require separate browser/field measurement.