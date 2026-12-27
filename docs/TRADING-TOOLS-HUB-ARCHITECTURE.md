# Trading Tools Hub — Architecture and Integration Decision

Review date: 27 December 2026

## 1. Current site baseline
- The existing `src/pages/[lang]/terminal.astro` uses TradingView's official `tv-advanced-chart` Web Component.
- It already enables `allow-symbol-change=true` and `show-drawing-toolbar=true`. The built-in TradingView symbol search can search the symbols supported by TradingView; the site's own quick watchlist is currently only eight Binance favorites.
- The current quick watchlist is BTC, ETH, BNB, SOL, XRP, ADA, DOGE, and LINK (USDT pairs).
- Timeframes are 1m, 5m, 15m, 1H, 4H, 1D, and 1W. Volume, RSI, and MACD are preloaded.
- The terminal is `noindex` and explicitly does not place or execute trades. Preserve its route and working chart behavior.
- TradingView's official dynamic-symbol tutorial documents `allow_symbol_change: true`: https://www.tradingview.com/widget-docs/tutorials/iframe/build-page/dynamic-symbols/.

## 2. Research findings

### ToolBox Pro
- Persian RTL toolbox with 56 unique tools across text, image, developer, calculator, PDF, and utility categories; searchable and grouped.
- Useful UX reference: search, categories, and opening one tool at a time.
- Not suitable for direct integration: no public API or reuse license was found; it is not trading-specific; its Pro pricing and FAQ conflict; the Pro button does not lead to a verifiable checkout; analytics/click tracking is not clearly described in the privacy policy.
- Its 'AI' summary/keyword tools are local extractive/frequency heuristics, not an LLM. Do not iframe, copy, or depend on it.

### OpenTick
- MIT-licensed lightweight TradingView alternative with a 51.6 KB browser engine, approximately 130 KB UI, eight timeframes, eight indicators, eleven drawing tools, depth of market, alerts, replay, and paper trading.
- Browser demo supports only four fixed crypto symbols and connects directly to public Binance market data; it falls back to simulated data when unavailable. The UI clearly labels live vs simulated data.
- Native backend is written in Rattle, x86-64 Linux only, and has a heavy bootstrap/build requirement; it is not a Cloudflare Pages/Workers deployment target.
- Good reference or candidate for a separate paper-trading engine; not a reason to replace the currently working TradingView chart.

### TickWire
- ISC-licensed TypeScript/Node package with Binance, Coinbase, Kraken, Alpaca, IBKR, OANDA, and Jupiter adapters; caching, candle-quality checks, indicators, alerts, backtesting, and risk guards.
- Node 20+ package, not a browser UI and not a drop-in Cloudflare Worker dependency; local file cache and Node-oriented modules require adaptation.
- Its own provider guide documents restrictions on redistribution/third-party display: Binance commercial use may require written consent; Coinbase/Kraken/Alpaca/IBKR/OANDA restrict public display or redistribution. Do not use these feeds for the public site without verifying the current provider contract and obtaining required permission.
- Keep it as a reference for data-quality checks, indicators, and backtesting, not as the public site's market-data backend by default.

## 3. Recommended product architecture

### Keep the current chart engine
- Retain TradingView for the primary chart while it meets the requirements. Its built-in symbol search already covers the symbols available in TradingView; the eight-symbol watchlist is only a favorites shortcut.
- Do not replace the chart with OpenTick or another engine until a reproducible requirement cannot be met by the current widget and the alternative passes data, performance, and visual QA.
- Add user-managed favorites rather than hardcoding every coin into a giant menu. Keep the chart's own symbol search available.

### Add a compact tools workspace
Keep the chart as the main focus. Open advanced tools in a collapsible side panel or tabbed drawer; do not put every calculator and indicator on screen at once.

Priority tools:
1. Position-size calculator (risk amount, stop distance, contract/lot size).
2. Risk/reward and scenario calculator (entry, invalidation, targets, R multiple).
3. PnL calculator (long/short, quantity, fees, funding assumptions).
4. Leverage and liquidation estimator (clearly state simplified assumptions).
5. Forex pip/lot value calculator.
6. ATR and volatility calculator.
7. DCA / average-entry calculator.
8. Compound-growth and drawdown calculator.

All calculators must be deterministic, unit-explicit, and covered by tests. They calculate from user-entered inputs; they do not recommend a trade or guarantee an outcome.

### Data and execution boundaries
- Separate chart UI from the market-data provider interface. Provider choice must include documented public display/redistribution rights, rate limits, geographic availability, and cost.
- Never put exchange secrets or private API keys in client-side code.
- Do not add live order placement, modification, or closure to the public terminal. Paper trading remains a separate educational feature.
- If paper trading is added, use historical or synthetic data first, label the source and mode clearly, and make leverage/fees/risk settings configurable. OpenTick's fixed 100,000 USD / 10x / 0.04% assumptions must not be copied as universal defaults.
- Never label fallback/simulated prices as live.

## 4. Implementation sequence
1. **Verify current symbol search:** test the TradingView search on desktop/mobile and confirm representative crypto symbols can be selected. The quick watchlist can remain a small set of favorites.
2. **Favorites UX:** add a clean, user-managed favorites list only if the built-in watchlist is insufficient; no new public market-data feed is needed for this step.
3. **Calculators:** implement the first four risk tools as isolated Astro/JavaScript components with unit tests and RTL/LTR support.
4. **Paper trading prototype:** evaluate the OpenTick browser engine in an isolated branch; adapt only the required JS modules and retain MIT notices. No live orders and no native Rattle backend.
5. **Provider selection:** choose a public-display-licensed data provider before implementing any new public market-data aggregation or alerts.

## 5. Design and performance constraints
- Preserve the current terminal URL and no-trade disclaimer.
- Maintain the existing site's premium, restrained visual identity; one primary focal point and progressive disclosure.
- Support fa/ar RTL and en/tr LTR, mobile, keyboard navigation, visible focus, and `prefers-reduced-motion`.
- Keep the initial terminal UI lightweight. Lazy-load optional tools and paper-trading modules only when opened.
- No new paid service or heavy dependency without explicit approval.

## Decision
Keep TradingView as the primary chart engine for now; its built-in symbol search already addresses broad symbol discovery. Use ToolBox Pro only as a UX reference, OpenTick as a possible browser-based paper-trading reference, and TickWire as a data-quality/indicator/backtesting reference. The immediate next implementation should be the compact set of deterministic trading calculators, not a wholesale replacement of the current terminal.