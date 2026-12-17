# Implementation Tasks: Vahid Zamani Personal Website

**Feature ID:** 001-personal-website  
**Version:** 1.0  
**Status:** Ready for Implementation

## Phase 1 — Repository Audit

- [ ] T001 — Inspect the complete repository structure.
- [ ] T002 — Review `package.json` and existing scripts.
- [ ] T003 — Inspect `astro.config.mjs`.
- [ ] T004 — Review `src/layouts/Base.astro`.
- [ ] T005 — Review homepage and language-specific routes.
- [ ] T006 — Inspect all existing components and global styles.
- [ ] T007 — Review Astro content collection schemas.
- [ ] T008 — Inspect existing Persian and English articles.
- [ ] T009 — Review Pages CMS configuration.
- [ ] T010 — Record current functionality and potential regressions.

**Completion criteria:** Existing architecture, routes, content, and CMS behavior are documented.

## Phase 2 — Design Foundation

- [ ] T011 — Define reusable CSS color variables.
- [ ] T012 — Establish typography for Persian and English.
- [ ] T013 — Define consistent spacing and sizing scales.
- [ ] T014 — Establish responsive layout rules.
- [ ] T015 — Define card, border, shadow, and glass styles.
- [ ] T016 — Establish consistent button and link styles.
- [ ] T017 — Implement accessible focus states.
- [ ] T018 — Add reduced-motion support.

**Completion criteria:** A consistent visual foundation works in both language directions.

## Phase 3 — Navigation and Hero

- [ ] T019 — Refine the existing desktop header.
- [ ] T020 — Improve the mobile navigation.
- [ ] T021 — Verify Persian and English language switching.
- [ ] T022 — Design the cinematic homepage hero.
- [ ] T023 — Add subtle atmospheric background effects.
- [ ] T024 — Add responsive typography and layout behavior.
- [ ] T025 — Verify navigation accessibility.

**Completion criteria:** Navigation and hero are polished, responsive, and functional.

## Phase 4 — Homepage

- [ ] T026 — Implement professional introduction.
- [ ] T027 — Create market category cards.
- [ ] T028 — Improve featured article presentation.
- [ ] T029 — Implement latest research section.
- [ ] T030 — Implement trading journal preview.
- [ ] T031 — Improve about section.
- [ ] T032 — Improve contact call to action.
- [ ] T033 — Refine footer.
- [ ] T034 — Verify section order and visual hierarchy.

**Completion criteria:** All agreed homepage sections are present and visually consistent.

## Phase 5 — Editorial and Content

- [ ] T035 — Improve article page layout.
- [ ] T036 — Improve article metadata presentation.
- [ ] T037 — Verify MDX rendering.
- [ ] T038 — Verify Persian RTL article rendering.
- [ ] T039 — Verify English LTR article rendering.
- [ ] T040 — Verify category navigation.
- [ ] T041 — Preserve all existing articles.
- [ ] T042 — Verify Pages CMS editing compatibility.

**Completion criteria:** Existing content remains accessible and the CMS workflow still works.

## Phase 6 — Markets and Trading Journal

- [ ] T043 — Improve cryptocurrency category presentation.
- [ ] T044 — Improve Forex category presentation.
- [ ] T045 — Improve Gold category presentation.
- [ ] T046 — Improve macroeconomic category presentation.
- [ ] T047 — Define consistent trading journal entry presentation.
- [ ] T048 — Display scenario, timeframe, risk, and invalidation information where available.
- [ ] T049 — Clearly distinguish published analysis from live market data.

**Completion criteria:** Market and journal sections display real available content without fabricated live values.

## Phase 7 — SEO and Accessibility

- [ ] T050 — Review page titles and descriptions.
- [ ] T051 — Verify canonical URLs.
- [ ] T052 — Verify Open Graph metadata.
- [ ] T053 — Verify language and direction attributes.
- [ ] T054 — Review sitemap and robots configuration.
- [ ] T055 — Check keyboard navigation.
- [ ] T056 — Check contrast and image alternative text.
- [ ] T057 — Check reduced-motion behavior.

**Completion criteria:** SEO and accessibility requirements are satisfied.

## Phase 8 — Quality Assurance

- [ ] T058 — Run the existing production build command.
- [ ] T059 — Resolve build errors.
- [ ] T060 — Test `/fa/`.
- [ ] T061 — Test `/en/`.
- [ ] T062 — Test all existing article URLs.
- [ ] T063 — Test mobile at 375px and 430px.
- [ ] T064 — Test tablet at 768px.
- [ ] T065 — Test desktop at 1440px and 1920px.
- [ ] T066 — Check browser console errors.
- [ ] T067 — Check broken links and layout overflow.
- [ ] T068 — Verify CMS compatibility.

**Completion criteria:** All critical tests pass without regressions.

## Phase 9 — Deployment

- [ ] T069 — Review final changes.
- [ ] T070 — Commit approved implementation.
- [ ] T071 — Push changes to GitHub.
- [ ] T072 — Verify Cloudflare Pages deployment.
- [ ] T073 — Inspect the live production website.
- [ ] T074 — Record final deployment status.

**Completion criteria:** Production website is deployed and verified.

## Execution Rules

1. Complete tasks in order unless a dependency requires otherwise.
2. Inspect existing files before editing.
3. Do not overwrite working functionality without justification.
4. Do not remove existing content.
5. Do not introduce unnecessary dependencies.
6. Test both languages after major changes.
7. Keep changes small enough to review and troubleshoot.
8. Do not mark a task complete without verification.
9. Report blockers instead of silently skipping tasks.
10. Preserve a working production build throughout implementation.

## First Execution Target

Start with Phase 1 — Repository Audit.

Do not begin visual implementation until the existing project structure and dependencies have been inspected.
