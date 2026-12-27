# Translation Model Review — Persian Financial Analysis (27 December 2026)

## Objective
Choose a low-cost, privacy-conscious translation model for one Persian source analysis to `en`, `ar`, and `tr`. This is a model evaluation, not an activation. No inference requests have been run.

## Candidate A — Cloudflare Workers AI M2M100 1.2B
- Model: `@cf/meta/m2m100-1.2b`.
- Purpose: translation-specialized many-to-many multilingual encoder/decoder; Cloudflare lists it under Translation and supports batch execution.
- Coverage: Meta's M2M100 1.2B model card lists all four required languages: English (`en`), Persian (`fa`), Arabic (`ar`), and Turkish (`tr`) among its 100 languages.
- Privacy: Cloudflare model page marks Zero Data Retention: Yes.
- Unit price: $0.342 per million input tokens and $0.342 per million output tokens; Cloudflare's pricing table equates this to 31,050 Neurons per million input tokens and 31,050 Neurons per million output tokens.
- Advantage: purpose-built translation and direct language-to-language coverage; likely the cleanest baseline for literal translation and preserving the source structure.
- Risk: language coverage does not guarantee high-quality financial terminology or accurate handling of trading levels. A glossary and numeric-invariant checks remain mandatory.

## Candidate B — Existing Cloudflare Workers AI Gemma 4 26B A4B
- Model: `@cf/google/gemma-4-26b-a4b-it`.
- Already used by the separate `vz-ai-editorial-engine` Worker via its existing AI binding.
- Cloudflare describes it as a general text-generation model with 35+ out-of-the-box languages and pre-training across 140+ languages; Zero Data Retention: Yes.
- Unit price: $0.10 per million input tokens and $0.30 per million output tokens; 9,091 Neurons per million input tokens and 27,273 Neurons per million output tokens.
- Advantage: stronger instruction-following potential for glossary enforcement, Markdown preservation, and financial-context constraints; lower listed unit price than M2M100.
- Risk: it is not a dedicated translation model. Its outputs may paraphrase, normalize, or editorialize source text unless tightly constrained and validated.

## Account-level cost rules
- Cloudflare Workers AI includes 10,000 Neurons per day at no charge on both Workers Free and Workers Paid plans. The daily allocation resets at 00:00 UTC.
- On Workers Free, requests beyond the free allocation fail. On Workers Paid, usage beyond the free allocation is billed at $0.011 per 1,000 Neurons.
- The 10,000-Neuron allowance is shared across the account's Workers AI workloads. The existing scheduled editorial Worker already consumes part of it; translation cannot assume the entire daily allowance is available.
- For M2M100, 10,000 Neurons corresponds to about 322,000 combined input+output tokens if no other Workers AI workload uses the allowance. This is only a theoretical ceiling, not a budget recommendation.
- The account's plan and current daily Workers AI Neuron usage have not been verified through an account usage endpoint. No translation inference was run, no AI binding was added to the admin Worker, and no paid usage was activated.

## Recommendation
1. Benchmark M2M100 first as the translation-specialized baseline; compare Gemma 4 only if M2M100 fails the financial terminology or formatting tests.
2. Use 10 representative Persian analyses (including tables, tickers, percentages, dates, entry/stop/target levels, and conditional scenarios) for a blind quality review across `en`, `ar`, and `tr`.
3. Run automated invariant checks: all numeric tokens, symbols, dates, tickers, timeframes, risk levels, scenario direction, and invalidation levels must remain unchanged.
4. Store translations as separate per-language versions with source hashes, statuses, and manual-edit locks. Never overwrite manual corrections automatically.
5. Before enabling automatic translation, inspect the Workers AI dashboard's current daily Neuron usage and account plan. Set a hard daily translation budget that leaves headroom for the existing scheduled editorial Worker. If a no-charge cap cannot be guaranteed, ask for explicit approval before enabling any usage that could incur charges.

## Sources
- Cloudflare Workers AI pricing and daily free allocation: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare M2M100 model and zero-data-retention details: https://developers.cloudflare.com/workers-ai/models/m2m100-1.2b/
- Meta M2M100 1.2B language coverage (includes `fa`, `ar`, `tr`, `en`): https://huggingface.co/facebook/m2m100_1.2B
- Cloudflare Gemma 4 model details: https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/