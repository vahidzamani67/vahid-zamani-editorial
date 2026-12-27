# Cinematic Landing — Engineering Guardrails

Status: implementation contract for the first cinematic landing concept. These are provisional acceptance budgets; the current production baseline must be measured before visual implementation and the budgets must not be used to claim an existing performance regression or improvement.

## 1. Product and implementation principles
- Editorial content and the primary route remain available immediately. Cinematic effects are progressive enhancement, never a gate in front of useful content.
- Preserve existing URLs, page copy, heading hierarchy, canonical/hreflang behavior, sitemap, robots directives, and structured data unless a separately reviewed migration explicitly requires a change.
- Keep the existing Astro architecture and current components. No rewrite and no new paid service.
- CSS and browser-native APIs first. Reuse existing project code before adding dependencies.
- No autoplay audio. Keep a visible direct-entry / skip control.
- No portrait or personal photo in the hero or globe; the personal image remains confined to the About page.
- Keep the interface restrained: one primary visual focal point per section, with no competing layers of glow, particles, cards, and motion.

## 2. Performance acceptance budgets
Measure the current main build first and record its actual output. The following are target limits for the new landing experience, not claims about the current site:

| Metric / asset | Target |
| --- | ---: |
| Largest Contentful Paint (mobile, p75) | <= 2.5 s |
| Interaction to Next Paint (p75) | <= 200 ms |
| Cumulative Layout Shift (p75) | <= 0.1 |
| Additional landing JavaScript (compressed, gzip) | <= 150 KB |
| Additional landing CSS (compressed, gzip) | <= 40 KB |
| Initial hero image / visual asset | <= 250 KB |
| Static fallback poster / preview | <= 150 KB |
| Each added WOFF2 font file | <= 100 KB |
| Font loading | Prefer existing licensed fonts; subset where practical and keep to two primary weights |

Budgets for added code/assets are incremental over the measured current baseline. If a target cannot be met, the PR must state the measured size, the user-visible benefit, the performance trade-off, and the mitigation. Do not silently relax the limits.

## 3. Motion and 3D
- Animate transform and opacity wherever possible; avoid layout-triggering animation.
- Target smooth 60 fps on supported devices, but never make animation necessary to understand or use the page.
- Honor prefers-reduced-motion: provide a static or near-static composition, remove nonessential transitions, and do not auto-run a long intro.
- Load expensive visual code only after the first meaningful paint / when needed. A static poster must be available as fallback.
- Do not add Three.js, Babylon.js, or another 3D framework by default. If a real need is demonstrated, submit a separate dependency proposal with compressed bundle impact, mobile fallback, and maintenance rationale before adding it.
- WebGL must be optional, lazy-loaded, and failure-safe if proposed and approved.

## 4. Responsive, language, and accessibility requirements
- Design and test at narrow mobile, tablet, and desktop widths.
- Support Persian and Arabic RTL, English and Turkish LTR. Prefer logical CSS properties (margin-inline, padding-inline, inset-inline, etc.) over left/right assumptions.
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
- Production build succeeds with the existing prebuild synchronization scripts.
- Preview checked at mobile, tablet, and desktop sizes in both RTL and LTR.
- Light and dark themes checked for contrast and layout.
- Reduced-motion and no-WebGL/static fallback checked.
- Keyboard navigation and visible focus checked.
- No console errors, broken assets, layout shifts, or blocked primary content.
- Existing routes, metadata, canonical/hreflang, sitemap, robots, and llms.txt checked for unintended changes.
- C4 Academy remains indexable and present in sitemap and llms.txt.
- Attach build output, preview URL, test notes, and bundle/asset measurements to the PR.

## 7. Current technical facts and open measurements
- Repository: vahidzamani67/vahid-zamani-editorial; baseline branch: main; audited commit: 85fbaa62687073a594bc35a2d4dc93df25215e4a.
- Build configuration: Astro 5.13 with MDX 4.3; prebuild runs sync-admin-content.mjs and sync-academy-artifact.mjs before astro build.
- The current localized homepage is src/pages/[lang]/index.astro; an existing MarketGlobe.astro component is imported there. Reuse and profile existing implementation before replacing or expanding it.
- The package manifest currently declares Astro and MDX as direct dependencies; no additional 3D framework is declared there.
- Actual build size, route-level JavaScript/CSS, LCP/INP/CLS, image payload, and font payload are not yet measured. Record them from a successful baseline build and real Preview measurements before claiming compliance.
- Open PRs #64 and #66 are separate operational work and must not be mixed into the cinematic landing implementation without explicit overlap review.