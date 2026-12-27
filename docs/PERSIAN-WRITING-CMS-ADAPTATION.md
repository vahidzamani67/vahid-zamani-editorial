# Persian Writing Rules for the Analysis CMS

Review date: 27 December 2026
Reference: https://github.com/ali2000hos/persian-writing (version 2.1.0, MIT)

## Assessment
The repository is a mature Persian-writing and RTL quality reference, not a ready-made browser editor. It covers Persian orthography, ZWNJ, Arabic/Persian character normalization, Persian digits, punctuation, mixed-direction text, register selection, market-copy claims, translation fidelity, and QA tooling. Its Python scripts use the standard library, but they are not directly runnable inside a Cloudflare Worker.

Use it as an editorial ruleset and behavioral reference for the CMS. Do not install the whole skill as a runtime dependency or copy its font/dictionary assets wholesale.

## Rules to adapt to the analysis editor

### 1. Persian orthography
- Warn on Arabic `ي` and `ك` in Persian prose; use Persian `ی` and `ک` where the text is actually Persian.
- Check common ZWNJ cases: `می‌شود`, `نمی‌خواهد`, plural/possessive suffixes, and compounds. Treat suggestions as warnings, not blind replacements.
- Use Persian digits in Persian prose and UI copy. Preserve Latin digits in URLs, emails, tickers, code, identifiers, exchange symbols, and machine-readable fields.
- Use Persian punctuation (`،` and `؛`) and Persian quotation marks (`«...»`) in Persian prose; keep code, URLs, and English fragments unchanged.
- Do not normalize text inside code, links, URLs, Markdown identifiers, placeholders, ticker symbols, or numeric trading levels.

### 2. RTL and mixed-direction content
- Set the document/editor direction explicitly from the language (`fa` and `ar`: RTL; `en` and `tr`: LTR).
- Use logical CSS properties rather than left/right assumptions.
- Wrap Latin tickers, symbols, URLs, and numeric identifiers in directionally isolated spans (`bdi` or `dir=ltr`) when mixed into Persian prose.
- Ensure each Persian paragraph, list item, heading, and table cell has a stable RTL reading order; test punctuation around Latin fragments.

### 3. Register and editorial tone
- Market analysis and website editorial copy use formal-but-human Persian: direct, precise, short sentences; `است` rather than bureaucratic `می‌باشد`; no filler or invented emphasis.
- Social captions and chat may use colloquial written Persian, but do not mix registers inside one artifact.
- Preserve the author's voice during editing; make the smallest correction that fixes a real issue.

### 4. Financial claims and factual safety
- Every price, performance claim, availability statement, deadline, guarantee, rating, and testimonial must trace to supplied or cited evidence.
- Never invent urgency, certainty, profit guarantees, win rates, or investment outcomes.
- Keep scenario language conditional: distinguish fact, observation, hypothesis, and forecast.
- Preserve limitations, caveats, hedges, and risk disclosures; do not turn a possibility into certainty.

### 5. Translation fidelity and trading invariants
- Keep one Persian source of truth and a terminology sheet for all target languages.
- Preserve every number, sign, decimal, percentage, currency, date, ticker, asset name, timeframe, entry, stop-loss, target, risk amount, scenario direction, and invalidation level.
- Preserve qualifiers and uncertainty (`ممکن است`, `احتمال`, `در صورت`, `تا زمانی که`) at the same strength.
- Do not add, omit, summarize, or editorialize facts during translation.
- Run automated numeric/symbol invariants and a human review/back-translation sample before publication.
- Lock manual edits per language so a new machine translation does not silently overwrite them.

## Implementation recommendation

1. Add a non-blocking lint panel to the existing CMS editor. Show warnings by category (orthography, ZWNJ, Arabic glyphs, digits, punctuation, bidi, register, claims) and let the author decide each correction.
2. Implement only a small JavaScript subset for live editor feedback. The existing `fa_lint.py` and `persian_cleanup.py` are Python reference implementations, not Worker-compatible runtime modules.
3. Keep cleanup opt-in and manual. Never run aggressive auto-cleanup on a financial analysis; it could alter numbers, symbols, URLs, code, or trading levels.
4. Add a server-side publication validator for protected trading fields and numeric invariants. A lint warning should not block an otherwise valid draft unless it is a high-confidence integrity/security failure.
5. Use the same glossary and protected-token rules in translation generation, preview, and publication validation.

## License and reuse boundaries
- Repository code and documentation are MIT-licensed. If substantial code is copied, retain the MIT copyright and permission notice.
- Bundled Vazirmatn/Lalezar fonts are under SIL OFL, not the repository's MIT license. The Persian word list has a separate upstream source.
- The current website's font stack should remain unchanged unless a separate brand/design review approves a change.
- Prefer adapting rules and writing a small Node/JavaScript validator over importing the full 453K-word dictionary or copying font assets.

## Useful upstream files
- `SKILL.md`: task routing and non-negotiable principles.
- `references/orthography.md`: ZWNJ, Persian characters/digits, punctuation, ezafe, mixed-direction text.
- `references/market-copy.md`: evidence-backed claims and Persian financial/commercial microcopy.
- `references/translation.md`: fidelity-first workflow, terminology sheet, back-translation, review lenses.
- `references/writing-style.md`: register detection and Persian AI-tell patterns.
- `scripts/fa_lint.py`: lint-only behavior and safe correction boundaries.
- `scripts/persian_cleanup.py`: broad cleanup implementation; do not run automatically on trading analysis.

## Decision
Adopt the editorial rules as the CMS quality baseline. Do not vendor the full toolkit, fonts, or dictionary. Build a compact JavaScript lint/invariant layer after the CMS source and translation API are ready.