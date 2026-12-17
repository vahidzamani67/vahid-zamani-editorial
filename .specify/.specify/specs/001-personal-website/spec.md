# Feature Specification: Vahid Zamani Personal Website

**Feature ID:** 001-personal-website  
**Status:** Draft  
**Version:** 1.0

## 1. Product Overview

Build a premium, bilingual personal website for Vahid Zamani, focused on financial markets, independent market research, trading insights, and professional identity.

The website must communicate expertise, independence, clarity, and a modern technology-driven identity.

The visual direction should be inspired by the cinematic depth and immersive 3D presentation of:
https://motionsites.org/prompts/future-3d-portfolio

This is a reference for visual direction, not a template to copy.

## 2. Target Audience

- Cryptocurrency traders and investors.
- Forex and gold market participants.
- People interested in macroeconomic analysis.
- Potential professional collaborators and clients.

## 3. Language Requirements

The website must support:

- Persian (fa): Right-to-left layout.
- English (en): Left-to-right layout.

Both language versions must have equivalent features and content structure.

Language switching must be easy to find and preserve the current page whenever a translated equivalent exists.

## 4. Visual Design Requirements

### 4.1 Overall Style

- Cinematic, premium, futuristic editorial design.
- Dark background with layered visual depth.
- Controlled gold and cyan accent colors.
- Glass-style navigation and selected interface elements.
- Subtle gradients, lighting, and atmospheric effects.
- Refined transitions and animations.
- Strong typography and clear visual hierarchy.

### 4.2 3D and Motion

- Use depth and dimensionality to create an immersive experience.
- Include subtle animated backgrounds or visual elements where appropriate.
- Motion must never interfere with reading or navigation.
- Respect prefers-reduced-motion.
- Avoid excessive effects and unnecessary JavaScript.

### 4.3 Responsive Design

The experience must work properly on:

- Desktop.
- Tablet.
- Mobile.

Mobile navigation must remain accessible and usable.

## 5. Website Structure

### 5.1 Homepage

The homepage must include:

- Hero section with name and professional introduction.
- Short description of the website's purpose.
- Clear navigation to major sections.
- Featured market analysis or latest articles.
- Market categories.
- About section preview.
- Contact section.
- Professional footer.

### 5.2 Market Research

A dedicated section for original financial market analysis.

Categories:

- Cryptocurrency.
- Forex.
- Gold.
- Macroeconomics.

Each article must support:

- Title.
- Publication date.
- Language.
- Category.
- Summary.
- Main content.
- Optional cover image.
- SEO metadata.

### 5.3 Trading Journal

A structured section for documenting trading ideas and market observations.

Each entry may include:

- Market or trading instrument.
- Date.
- Direction or scenario.
- Timeframe.
- Entry thesis.
- Risk considerations.
- Target and invalidation levels.
- Final observations.

This section is primarily an educational and analytical journal, not an automated trade execution system.

### 5.4 Markets Overview

Create a clean interface for navigating market categories:

- BTC and major cryptocurrencies.
- Forex pairs.
- Gold (XAUUSD).
- Macroeconomic indicators.

External live data integrations are optional future enhancements and must not be simulated with fake real-time values.

### 5.5 About

Include:

- Professional introduction.
- Areas of interest and expertise.
- Trading and research philosophy.
- Links to professional profiles where available.

### 5.6 Contact

Provide:

- Contact information when supplied.
- Social and professional links.
- A clear contact call to action.

Do not invent contact details or personal credentials.

## 6. Content Management

Preserve the existing Astro content collections and Pages CMS integration.

The owner must be able to:

- Create and edit articles.
- Manage Persian and English content.
- Assign categories.
- Add publication dates and summaries.
- Add optional images.

Do not replace the existing CMS unless a technical limitation is demonstrated and an alternative is approved.

## 7. Technical Requirements

Existing technology:

- Astro 5.
- Static site generation.
- GitHub repository.
- Cloudflare Pages deployment.
- Astro content collections.
- Existing MDX support.

Implementation requirements:

- Preserve the existing architecture wherever possible.
- Reuse existing components and layouts when appropriate.
- Keep dependencies minimal.
- Avoid unnecessary client-side frameworks.
- Preserve existing URLs and content.
- Maintain compatibility with Cloudflare Pages.

## 8. SEO and Accessibility

- Semantic HTML.
- Unique page titles and descriptions.
- Open Graph metadata.
- Appropriate canonical URLs.
- Sitemap and robots configuration.
- Keyboard-accessible navigation.
- Visible focus states.
- Sufficient contrast.
- Meaningful image alternative text.
- Correct language and direction attributes.

## 9. Performance

- Optimize images.
- Minimize JavaScript.
- Avoid unnecessary animation libraries.
- Prevent layout shifts.
- Keep the site responsive and fast.
- Avoid large visual assets that negatively affect loading.

## 10. Functional Requirements

**FR-001:** Visitors can access Persian and English versions.

**FR-002:** Visitors can switch languages easily.

**FR-003:** Visitors can navigate all major website sections.

**FR-004:** Visitors can browse and read market research articles.

**FR-005:** Articles display their publication date and category.

**FR-006:** Visitors can browse trading journal entries.

**FR-007:** The website provides navigation to cryptocurrency, forex, gold, and macroeconomic content.

**FR-008:** The owner can manage content through the existing CMS workflow.

**FR-009:** All pages work on mobile, tablet, and desktop.

**FR-010:** Navigation and core functionality work without JavaScript wherever practical.

**FR-011:** The website preserves existing working routes and content.

**FR-012:** The website provides appropriate SEO metadata for both languages.

## 11. Acceptance Criteria

The feature is accepted when:

1. The production build completes successfully.
2. `/fa/` loads correctly.
3. `/en/` loads correctly.
4. Both language layouts use the correct text direction.
5. Language switching works.
6. Existing articles remain accessible.
7. Existing Pages CMS functionality is preserved.
8. Navigation works on desktop and mobile.
9. No major layout or console errors are introduced.
10. The design follows the agreed cinematic and premium visual direction.
11. Accessibility and reduced-motion requirements are respected.
12. Cloudflare Pages deployment succeeds.

## 12. Out of Scope

The following are not part of this initial implementation:

- User registration and login.
- Paid subscriptions.
- Automated trading or order execution.
- Cryptocurrency wallet integration.
- Live trading signals.
- Payment gateways.
- Complex backend services.

These may be considered in future specifications.

## 13. Implementation Principle

Improve the existing website incrementally.

Do not rebuild the project from scratch.

Do not remove working functionality to achieve visual changes.

Prioritize a coherent, premium user experience while preserving performance, accessibility, SEO, content, and maintainability.
