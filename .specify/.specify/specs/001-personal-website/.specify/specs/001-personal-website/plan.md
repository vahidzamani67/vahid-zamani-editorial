# Implementation Plan: Vahid Zamani Personal Website

**Feature ID:** 001-personal-website  
**Version:** 1.0  
**Status:** Draft

## 1. Technical Context

### Existing Stack

- Astro 5
- Static site generation
- MDX integration
- Astro content collections
- GitHub repository
- Cloudflare Pages
- Pages CMS

### Implementation Strategy

Upgrade the existing project incrementally.

Do not replace the existing framework, content system, deployment pipeline, or CMS.

Before modifying any file, inspect its current contents and identify dependencies.

## 2. Proposed Architecture

Maintain the existing Astro architecture.

Recommended organization:

- `src/layouts/` — shared page layouts.
- `src/components/` — reusable interface components.
- `src/pages/` — language-specific routes.
- `src/content/posts/` — market research articles.
- `public/` — static assets.
- `.specify/` — project specifications and implementation documentation.

Keep Persian and English routes independent where necessary, while sharing reusable components.

## 3. Design System

### Color Palette

Use CSS custom properties for consistent styling.

Suggested initial palette:

- Background: `#080B12`
- Secondary background: `#101827`
- Surface: `#151E2D`
- Gold accent: `#D6B36A`
- Cyan accent: `#55D6D2`
- Primary text: `#F2F4F7`
- Secondary text: `#A6B0BF`

These values are initial design tokens and may be refined during implementation.

### Typography

- Use a high-quality Persian font with proper RTL support.
- Use a clean modern sans-serif font for English.
- Maintain readable line lengths and consistent typography scales.

### Visual Language

- Layered dark backgrounds.
- Subtle gradients and atmospheric lighting.
- Restrained glass effects.
- Fine borders and controlled shadows.
- Premium cards and editorial layouts.
- Smooth but lightweight transitions.

## 4. Component Plan

Inspect existing components before creating replacements.

Implement or improve the following reusable components:

1. SiteHeader
2. LanguageSwitcher
3. MobileNavigation
4. HeroSection
5. SectionHeading
6. MarketCategoryCard
7. ArticleCard
8. FeaturedArticle
9. TradingJournalCard
10. AboutSection
11. ContactSection
12. SiteFooter

Avoid duplicate components and unnecessary abstraction.

## 5. Homepage Implementation

The homepage should follow this visual order:

1. Premium navigation.
2. Cinematic hero section.
3. Professional introduction.
4. Market categories.
5. Featured research.
6. Latest articles.
7. Trading journal preview.
8. About section.
9. Contact call to action.
10. Footer.

The hero section should be the strongest visual element without compromising usability.

## 6. Motion and Visual Effects

Use CSS-first animation wherever practical.

Potential effects:

- Subtle background glow.
- Layered gradients.
- Gentle floating decorative elements.
- Hover transitions.
- Smooth section reveals.
- Refined navigation transitions.

Rules:

- Avoid continuous heavy animations.
- Avoid unnecessary WebGL or 3D dependencies.
- Respect reduced-motion preferences.
- Keep content readable during animation.
- Ensure effects degrade gracefully on mobile.

## 7. Content and CMS Integration

Preserve the current content collection schema unless a necessary change is identified.

Verify:

- Existing Persian articles.
- Existing English articles.
- Publication dates.
- Categories.
- Summaries.
- MDX rendering.
- Pages CMS configuration.

If schema changes are needed, make them backward-compatible.

## 8. SEO and Metadata

Review and improve:

- Page titles.
- Meta descriptions.
- Canonical URLs.
- Open Graph metadata.
- Social sharing images.
- Language metadata.
- Sitemap.
- Robots configuration.

Do not change existing URLs without a clear migration plan.

## 9. Responsive Implementation

Test at these viewport widths:

- Mobile: 375px.
- Large mobile: 430px.
- Tablet: 768px.
- Desktop: 1440px.
- Wide desktop: 1920px.

Check:

- Header behavior.
- Navigation.
- Hero typography.
- Card layouts.
- RTL alignment.
- Overflow.
- Footer layout.

## 10. Implementation Phases

### Phase 1 — Audit

- Inspect the existing repository.
- Identify current routes and components.
- Review content collections.
- Review CMS configuration.
- Record existing functionality.
- Identify technical risks.

Deliverable: repository audit report.

### Phase 2 — Design Foundation

- Establish CSS design tokens.
- Refine typography.
- Improve global layout.
- Establish spacing and responsive rules.
- Define reusable visual patterns.

Deliverable: consistent design foundation.

### Phase 3 — Navigation and Hero

- Improve the site header.
- Implement responsive navigation.
- Improve language switching.
- Build the cinematic hero section.

Deliverable: completed navigation and hero.

### Phase 4 — Homepage Sections

- Build market category cards.
- Improve featured article presentation.
- Add latest research section.
- Add trading journal preview.
- Improve about and contact sections.

Deliverable: complete homepage.

### Phase 5 — Content Pages

- Improve article layouts.
- Verify Persian and English article rendering.
- Improve category navigation.
- Preserve content management functionality.

Deliverable: consistent editorial experience.

### Phase 6 — Quality Assurance

- Run production build.
- Check all routes.
- Test responsive layouts.
- Check browser console.
- Verify SEO metadata.
- Verify CMS compatibility.
- Check accessibility and reduced motion.

Deliverable: quality assurance report.

### Phase 7 — Deployment

- Commit approved changes.
- Push to GitHub.
- Verify Cloudflare Pages deployment.
- Check the live website.

Deliverable: deployed production website.

## 11. Quality Gates

The following commands must be checked against the existing package scripts:

```bash
npm install
npm run build
```

Do not assume additional scripts exist.

Before completion:

- Build must succeed.
- No existing article may disappear.
- Both language versions must work.
- CMS must remain operational.
- No secrets may be committed.
- No broken internal links may be introduced.

## 12. Risks and Mitigations

**Risk:** Existing layout changes break language-specific pages.

Mitigation: test both `/fa/` and `/en/` after every major phase.

**Risk:** New visual effects reduce performance.

Mitigation: prioritize CSS effects and optimized assets.

**Risk:** Content collection changes break existing articles.

Mitigation: maintain backward compatibility.

**Risk:** CMS functionality is affected.

Mitigation: preserve configuration and verify the editing workflow.

**Risk:** Design becomes visually cluttered.

Mitigation: use a restrained visual hierarchy and consistent spacing.

## 13. Final Deliverable

A polished, bilingual, responsive, cinematic personal website that:

- Preserves the current Astro project.
- Maintains existing content and CMS functionality.
- Presents market research professionally.
- Provides a distinctive premium visual identity.
- Deploys successfully through Cloudflare Pages.
