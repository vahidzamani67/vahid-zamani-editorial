# SenPai Method Adaptation for Vahid Zamani Trading Academy

Review date: 27 December 2026
Reference reviewed: https://github.com/MatinSenPai/senpai-academy
Repository note: the user-supplied path `MatinSenPai/senpai` returned 404. GitHub search identified `MatinSenPai/senpai-academy` as the matching public SenPai learning project; this adaptation assumes that is the intended source.

## 1. What the project is — and is not
The SenPai Academy repository is an agent-native teaching protocol and skills pack, not a drop-in LMS or a ready-made course website. It provides structured teach, practice, assess, review, and finish workflows; hint discipline; spaced retrieval; transfer challenges; progress state; and optional Python tools for local/Obsidian course management.

The repository is Apache-2.0 licensed. Reuse of substantial code requires retaining the license and notices. For this site, the strongest value is the teaching method and course-state model; we should not deploy the entire agent framework or its optional local Python/Obsidian tooling into the Astro/Cloudflare runtime.

## 2. Preserve the existing Academy
- Keep the current 20-lesson A–D curriculum and its existing URLs.
- Keep C4 published, indexable, and present in sitemap and `llms.txt`; do not remove or noindex it.
- Do not reorder or replace published lessons as part of this adaptation. Add practice and mastery layers around the existing content.
- Keep Persian as the source language; translations remain separate and must preserve trading levels, symbols, and numerical values.

## 3. Trading lesson learning loop

### Teach
1. State one measurable learning objective and its prerequisites.
2. Explain one concept in concise Persian, then show one worked chart/example.
3. Ask the learner to identify the evidence before presenting the explanation.
4. Separate market observation, hypothesis, confirmation, invalidation, and risk plan.

### Practice
1. Present one scenario at a time, not a long quiz list.
2. Ask the learner to submit a structured analysis: context, structure, setup, entry condition, invalidation, stop, target, position risk, and rationale.
3. Give one hint at a time. Hints progress from concept reminder to evidence pointer to partial scaffold.
4. Give feedback against the rubric; do not reveal the full solution before a genuine attempt unless the learner explicitly asks to see it.

### Assess
- Use a new scenario rather than repeating the worked example.
- No hints during a mastery check.
- Score the quality of the process and risk discipline, not whether a directional guess happened to be correct.
- Require the learner to explain what would invalidate the scenario.

### Review and transfer
- Schedule short retrieval reviews for concepts the learner missed. A provisional 1/3/7/14-day cadence can be tested, then adjusted from observed retention.
- Revisit concepts in a different market regime or timeframe so the learner must transfer the principle rather than memorize one chart.
- End each lesson with mastery status, one next action, and a concise handoff to the next lesson.

## 4. Trading-specific assessment rubric

| Dimension | Weight | What is assessed |
| --- | ---: | --- |
| Market context and structure | 20% | Trend/range, timeframe alignment, relevant structure |
| Setup validity and evidence | 20% | Confirmation, liquidity/market-structure evidence, absence of forced entries |
| Entry, invalidation, and levels | 20% | Clear trigger, invalidation condition, coherent stop/target placement |
| Position sizing and risk | 25% | Risk amount, stop distance, size calculation, exposure and R:R discipline |
| Scenario reasoning and uncertainty | 15% | Conditional language, alternatives, what would change the view |

Do not reward a lucky profitable outcome when the process violated risk rules. Do not penalize a well-reasoned invalidated scenario simply because price moved the other way.

## 5. Scenario-bank format
Each practice scenario should contain:
- `scenario_id`, lesson/course reference, version, difficulty, language, and learning objective.
- Market and timeframe; a historical or synthetic chart/data snapshot with source and timestamp.
- Student prompt and a structured response schema.
- Hint ladder (one hint per level), answer key, reasoning, and common misconceptions.
- Rubric and explicit invalidation/risk criteria.
- A note identifying whether the data is historical, synthetic, delayed, or live. Never present simulated data as live.

Start with synthetic or archived snapshots for teaching. Do not turn the tutor into a live buy/sell signal service and do not execute trades from the Academy.

## 6. Suggested progress data model for the planned account system

### `lesson_progress`
- `user_id`, `course_id`, `lesson_id`, `status`, `mastery_level`, `best_score`, `attempt_count`, `hint_count`, `last_attempt_at`, `review_due_at`, `updated_at`.

### `practice_attempts`
- `id`, `user_id`, `lesson_id`, `scenario_id`, `answer_json`, `rubric_score`, `feedback_json`, `hint_level_used`, `created_at`.

### `scenario_bank`
- `scenario_id`, `lesson_id`, `market`, `timeframe`, `data_snapshot_ref`, `prompt_fa`, `answer_key`, `hints_json`, `rubric_json`, `difficulty`, `version`, `data_kind`.

Keep lesson content, scenario data, attempts, and translations separate. Enforce user ownership on every progress/attempt query; never expose another learner's submissions.

## 7. Implementation sequence
1. **Content metadata first:** add objective, prerequisites, key terms, estimated time, and one practice objective to existing lesson metadata without changing public routes.
2. **Static practice prototype:** build a clean, accessible practice block using authored scenarios and deterministic rubric checks. No AI inference or paid API required.
3. **Scenario bank:** create a small, reviewed set of scenarios for the first course; expand only after learner feedback.
4. **Account integration:** when the planned account system is approved and ready, persist progress, attempts, and review due dates in D1 with strict per-user access control.
5. **AI tutor later:** only after model quality, privacy, data retention, and shared Workers AI usage/cost are verified and the user explicitly approves activation.

## 8. UX and safety constraints
- One task or question per screen; keep the interface calm and uncluttered.
- Support Persian RTL and English/Arabic/Turkish direction correctly.
- Keyboard access, visible focus, mobile layouts, and reduced-motion behavior are required.
- Hints must guide reasoning, not leak the answer immediately.
- No fabricated market facts, live signals, guaranteed outcomes, or personalized trade instructions.
- All risk examples must show assumptions and units; protect numbers and symbols during translation.
- Keep the tutor educational. It must not place, modify, or close trades.

## Decision
Adopt the SenPai teaching protocol and progress concepts as the learning-design reference for the existing Academy. Do not import its local Python/Obsidian tooling or replace the current course platform. Start with metadata and a deterministic practice prototype; connect D1 progress and AI tutoring only in the planned account phase after explicit architecture/cost review.