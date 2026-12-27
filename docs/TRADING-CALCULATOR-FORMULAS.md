# Trading Calculator Core — Formula and Unit Reference

Status: reference for `src/lib/trading-calculators.mjs` (PR #82).

## Shared conventions
- Prices are positive finite numbers in the instrument's quote currency per base/contract unit.
- Monetary inputs/outputs must use an explicitly selected currency. Do not mix account and quote currencies without a conversion rate.
- `contractMultiplier` is the quote-currency value of a one-price-unit move for one quantity unit. For a simple linear spot/base-unit calculation it is `1`.
- Quantity is floored to the instrument's `quantityStep`; it is never rounded up to exceed the risk budget.
- These functions calculate values from inputs. They do not predict price, recommend a trade, or place orders.

## Position size for a linear instrument

Inputs: side, risk amount, entry, stop, contract multiplier, quantity step/min/max, optional leverage.

\[\text{riskPerUnit}=|\text{entry}-\text{stop}|\times\text{contractMultiplier}\]

\[\text{rawQuantity}=\frac{\text{riskAmount}}{\text{riskPerUnit}}\]

`quantity` is `rawQuantity` floored to `quantityStep`. For a long, stop must be below entry; for a short, stop must be above entry.

\[\text{notional}=\text{quantity}\times\text{entry}\times\text{contractMultiplier}\]

\[\text{initialMarginEstimate}=\frac{\text{notional}}{\text{leverage}}\]

Excluded from estimated risk: fees, slippage, funding, gaps, maintenance margin, and inverse-contract payoff. The UI must state these assumptions.

## Risk/reward

\[\text{R:R}=\frac{\text{reward distance}}{\text{risk distance}}\]

Long: risk = entry − stop; reward = target − entry. Short: risk = stop − entry; reward = entry − target. A stop on the wrong side is rejected.

## Linear PnL

\[\text{grossPnL}=\text{direction}\times(\text{exit}-\text{entry})\times\text{quantity}\times\text{contractMultiplier}\]

\[\text{fees}=\text{entryNotional}\times\text{entryFeeRate}+\text{exitNotional}\times\text{exitFeeRate}\]

\[\text{netPnL}=\text{grossPnL}-\text{fees}-\text{fundingCost}\]

`direction` is +1 for long and −1 for short. Fee rates are decimal fractions (0.001 = 0.1%). `fundingCost` is positive when paid and negative when received. Slippage is not included.

## Simplified isolated liquidation estimate

This is an educational approximation for a linear contract in isolated margin only. It requires the applicable maintenance-margin rate (`MMR`) and excludes fees, funding, tier deductions, cross collateral, and exchange-specific liquidation rules.

\[P_{liq,long}=\frac{P_{entry}(1-1/L)-M_{extra}}{1-MMR}\]

\[P_{liq,short}=\frac{P_{entry}(1+1/L)+M_{extra}}{1+MMR}\]

`L` is leverage; `M_extra` is additional margin per unit in quote currency. `MMR` is a decimal fraction. The UI must label this an estimate and ask the user to verify their exchange's current maintenance tiers. Do not imply it is an exact exchange liquidation price.

## Forex pip value

\[\text{pipValueQuote}=\text{lots}\times\text{lotSize}\times\text{pipSize}\]

\[\text{pipValueAccount}=\text{pipValueQuote}\times\text{quoteToAccountRate}\]

`quoteToAccountRate` means one unit of the pair's quote currency expressed in the account currency. It is required; use `1` only when account currency equals quote currency. JPY pairs commonly use a pip size of `0.01`; other common FX pairs use `0.0001`, but the instrument specification must decide.

## ATR percentage

\[\text{ATR\%}=\frac{\text{ATR}}{\text{referencePrice}}\times100\]

ATR may be zero; reference price must be positive.

## DCA weighted average

\[\text{averagePrice}=\frac{\sum_i(\text{price}_i\times\text{quantity}_i)}{\sum_i\text{quantity}_i}\]

Fees and funding are excluded. Inputs must represent fills in the same instrument and currency.

## Compound growth

Let `r` be the decimal return per period and `n` the non-negative integer number of periods.

\[\text{factor}=(1+r)^n\]

For contributions at the end of each period:

\[FV=P(1+r)^n+C\frac{(1+r)^n-1}{r}\]

For contributions at the beginning of each period, multiply the contribution term by `(1+r)`. If `r = 0`, `FV = P + Cn`. `r` must be greater than −1. This is a mathematical projection, not a forecast or expected return.

## UI requirements
- Show currency, quantity unit, price unit, fee-rate format, timeframe/period, and whether values are estimates.
- Never silently assume account currency conversion, contract multiplier, maintenance margin rate, or instrument type.
- Do not show liquidation estimates for cross margin, inverse contracts, or unknown maintenance tiers.
- Preserve full precision internally; format only at display time using the instrument's tick/quantity precision.
- Include the relevant exclusions next to each output, not hidden in a generic disclaimer.
- Cover formulas with deterministic tests for long/short, zero return, quantity-step flooring, invalid inputs, and fees/funding.