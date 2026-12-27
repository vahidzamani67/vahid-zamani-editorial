# Cinematic Landing — Engineering Guardrails

Status: implementation contract for the first cinematic landing concept. Performance targets below are based on the measured 27 December 2026 main-site build; they are advisory acceptance budgets until the new design is implemented and measured.

## 1. Product and implementation principles
- Editorial content and the primary route remain available immediately. Cinematic effects are progressive enhancement, never a gate in front of useful content.
- Preserve existing URLs, page copy, heading hierarchy, canonical/hreflang behavior, sitemap, robots directives, and structured data unless a separately reviewed migration explicitly requires a change.
- Keep the existing Astro architecture and current components. No rewrite and no new paid service.
- CSS and browser-native APIs first. Reuse existing project code before adding dependencies.
- No autoplay audio. Keep a visible direct-entry / skip control.
- No portrait or personal photo in the hero or globe; the personal image remains confined to the About page.
- Keep the interface restrained: one primary visual focal point per section, with no competing layers of glow, particles, cards, and motion.

## 2. Measured baseline and performance acceptance budgets
The current main-equivalent build was measured by `scripts/report-build-metrics.mjs` in GitHub Actions. See `docs/PERFORMANCE-BASELINE-20261227.md` for the full report. No runtime source was changed in the measurement branch.

| Metric / asset | Current baseline | New landing target |
| --- | ---: | ---: |
| Homepage JavaScript, gzip (external + inline) | 9.3 KiB | <= 40 KiB total (<= 30 KiB added) |
| Homepage CSS, gzip (external) | 12.4 KiB | <= 32 KiB total (<= 20 KiB added) |
| Homepage HTML, raw | 52.3 KiB fa / 46.0 KiB en | Keep close to baseline; no large inline libraries |
| LCP (mobile, p75) | Not yet measured | <= 2.5 s |
| INP (p75) | Not yet measured | <= 200 ms |
| CLS (p75) | Not yet measured | <= 0.1 |
| Initial hero image / visual asset | To be measured per design | <= 250 KB |
| Static fallback poster / preview | To be measured per design | <= 150 KB |
| Each added WOFF2 font file | 10 font files / 152.5 KiB total site-wide | <= 100 KB per file |

JavaScript/CSS targets are incremental over the measured homepage baseline. If a target cannot be met, the PR must state the measured size, user-visible benefit, trade-off, and mitigation. Do not silently relax the limits. Static bundle metrics do not replace browser/lab or field Core Web Vitals.

## 3. Motion and 3D
- Animate `transform` and `opacity` wherever possible; avoid layout-triggering animation.
- Target smooth 60 fps on supported devices, but never make animation necessary to understand or use the page.
- Honor `prefers-reduced-motion`: provide a static or near-static composition, remove nonessential transitions, and do not auto-run a long intro.
- Load expensive visual code only after the first meaningful paint / when needed. A static poster must be available as fallback.
- Do not add Three.js, Babylon.js, or another 3D framework by default. If a real need is demonstrated, submit a separate dependency proposal with compressed bundle impact, mobile fallback, and maintenance rationale before adding it.
- WebGL must be optional, lazy-loaded, and failure-safe if proposed and approved.

## 4. Responsive, language, and accessibility requirements
- Design and test at narrow mobile, tablet, and desktop widths.
- Support Persian and Arabic RTL, English and Turkish LTR. Prefer logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`, etc.) over left/right assumptions.
- No fixed-width hero composition that clips on mobile; controls remain reachable and readable.
- All actions must be keyboard-operable, visibly focusable, and have accessible names.
- Maintain sufficient contrast in both light and dark themes.
- Do not communicate meaning through color or animation alone.
- Provide a usable experience when JavaScript, WebGL, or animation is unavailable.

## 5. Design handoff contract (Claude → engineering)
Each design package must include:
1. Desktop and mobile visual examples.
2. Exact light/dark color tokens, typography and font licensing/source, spacing, radii, borders, shadows, and motion timings.
3. Hero layout, hierarchy, responsive behavior, and direct-entry / skip behavior.
4. Interaction states, focus states, loading/error/fallback states, and reduced-motion version.
5. Asset inventory with dimensions, formats, and compressed file-size estimates.
6. RTL and LTR examples; no changes to existing copy, headings, or URL structure.

Engineering review checks accessibility, Astro compatibility, SEO preservation, and performance budgets before implementation. Any required design adjustment is recorded against the handoff; visual intent should be preserved where technically feasible.

## 6. QA evidence required before merge
- Production build succeeds with the existing prebuild synchronization scripts and the postbuild asset report.
- Preview checked at mobile, tablet, and desktop sizes in both RTL and LTR.
- Light and dark themes checked for contrast and layout.
- Reduced-motion and no-WebGL/static fallback checked.
- Keyboard navigation and visible focus checked.
- No console errors, broken assets, layout shifts, or blocked primary content.
- Existing routes, metadata, canonical/hreflang, sitemap, robots, and `llms.txt` checked for unintended changes.
- C4 Academy remains indexable and present in sitemap and `llms.txt`.
- Attach build output, preview URL, test notes, and bundle/asset measurements to the PR.

## 7. Current technical facts and open measurements
- Repository: `vahidzamani67/vahid-zamani-editorial`; baseline branch: `main`; audited commit: `85fbaa62687073a594bc35a2d4dc93df25215e4a`.
- Build configuration: Astro 5.13 with MDX 4.3; `prebuild` runs `sync-admin-content.mjs` and `sync-academy-artifact.mjs` before `astro build`.
- The current localized homepage is `src/pages/[lang]/index.astro`; an existing `MarketGlobe.astro` component is imported there. Reuse and profile existing implementation before replacing or expanding it.
- The package manifest currently declares Astro and MDX as direct dependencies; no additional 3D framework is declared there.
- Measured homepage payload: 9.3 KiB gzip JS and 12.4 KiB gzip external CSS; raw HTML is 52.3 KiB for fa and 46.0 KiB for en.
- The whole static build is 8,476.3 KiB across 153 files. The VIP HTML page is a separate large-page issue and is tracked independently; it is not part of the landing budget.
- LCP/INP/CLS, inline style attributes, and real-user performance remain unmeasured. Record them from browser/Preview testing before claiming Core Web Vitals compliance.
- Open operational PRs and CMS Worker changes are separate from the cinematic landing implementation and must not be mixed into it without explicit overlap review.