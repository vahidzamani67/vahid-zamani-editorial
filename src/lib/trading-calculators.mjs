const EPSILON = 1e-12;

function positive(name, value) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(name + " must be a finite number greater than zero.");
  }
  return value;
}

function nonNegative(name, value) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(name + " must be a finite number greater than or equal to zero.");
  }
  return value;
}

function sideValue(side) {
  if (side !== "long" && side !== "short") {
    throw new TypeError('side must be either "long" or "short".');
  }
  return side === "long" ? 1 : -1;
}

function floorToStep(value, step) {
  if (step === 0) return value;
  const decimalPlaces = (number) => {
    const text = String(number).toLowerCase();
    if (text.includes("e-")) return Math.min(12, Number(text.split("e-")[1]));
    return Math.min(12, (text.split(".")[1] || "").length);
  };
  const scale = 10 ** Math.max(decimalPlaces(value), decimalPlaces(step));
  const units = Math.floor((value * scale + EPSILON * scale) / (step * scale));
  return Number(((units * step * scale) / scale).toPrecision(12));
}

/**
 * Calculate position size for a linear instrument.
 * riskAmount and returned monetary values use the same quote/account currency.
 * Fees, slippage, funding, maintenance margin and inverse contracts are excluded.
 */
export function calculateLinearPositionSize({
  riskAmount,
  entryPrice,
  stopPrice,
  contractMultiplier = 1,
  quantityStep = 0,
  minQuantity = 0,
  maxQuantity = Number.POSITIVE_INFINITY,
  leverage,
}) {
  positive("riskAmount", riskAmount);
  positive("entryPrice", entryPrice);
  positive("stopPrice", stopPrice);
  positive("contractMultiplier", contractMultiplier);
  nonNegative("quantityStep", quantityStep);
  nonNegative("minQuantity", minQuantity);
  if (!(maxQuantity === Number.POSITIVE_INFINITY || (Number.isFinite(maxQuantity) && maxQuantity > 0))) {
    throw new RangeError("maxQuantity must be positive or Infinity.");
  }
  if (leverage !== undefined) positive("leverage", leverage);

  const distance = Math.abs(entryPrice - stopPrice);
  positive("stop distance", distance);

  const riskPerUnit = distance * contractMultiplier;
  const rawQuantity = riskAmount / riskPerUnit;
  const quantity = floorToStep(rawQuantity, quantityStep);

  if (quantity <= 0 || quantity + EPSILON < minQuantity) {
    throw new RangeError("Calculated quantity is below the instrument minimum.");
  }
  if (quantity - EPSILON > maxQuantity) {
    throw new RangeError("Calculated quantity exceeds the instrument maximum.");
  }

  const estimatedRisk = quantity * riskPerUnit;
  const notional = quantity * entryPrice * contractMultiplier;
  const requiredMargin = leverage === undefined ? null : notional / leverage;

  return {
    quantity,
    rawQuantity,
    riskPerUnit,
    estimatedRisk,
    riskBudgetRemaining: Math.max(0, riskAmount - estimatedRisk),
    notional,
    requiredMargin,
    leverage: leverage ?? null,
    assumptions: "Linear instrument; excludes fees, slippage, funding and maintenance margin.",
  };
}

/** Calculate a directional reward-to-risk ratio from entry, stop and target. */
export function calculateRiskReward({ side, entryPrice, stopPrice, targetPrice }) {
  const direction = sideValue(side);
  positive("entryPrice", entryPrice);
  positive("stopPrice", stopPrice);
  positive("targetPrice", targetPrice);

  const riskPerUnit = direction === 1 ? entryPrice - stopPrice : stopPrice - entryPrice;
  const rewardPerUnit = direction === 1 ? targetPrice - entryPrice : entryPrice - targetPrice;
  positive("risk distance", riskPerUnit);
  nonNegative("reward distance", rewardPerUnit);

  return {
    riskPerUnit,
    rewardPerUnit,
    ratio: rewardPerUnit / riskPerUnit,
  };
}

/**
 * Calculate PnL for a linear instrument.
 * fundingCost is positive when paid and negative when received.
 * Fee rates are decimal fractions (0.001 = 0.1%).
 */
export function calculateLinearPnl({
  side,
  entryPrice,
  exitPrice,
  quantity,
  contractMultiplier = 1,
  entryFeeRate = 0,
  exitFeeRate = 0,
  fundingCost = 0,
}) {
  const direction = sideValue(side);
  positive("entryPrice", entryPrice);
  positive("exitPrice", exitPrice);
  positive("quantity", quantity);
  positive("contractMultiplier", contractMultiplier);
  nonNegative("entryFeeRate", entryFeeRate);
  nonNegative("exitFeeRate", exitFeeRate);
  if (entryFeeRate > 1 || exitFeeRate > 1) {
    throw new RangeError("Fee rates must be decimal fractions no greater than 1.");
  }
  if (!Number.isFinite(fundingCost)) {
    throw new RangeError("fundingCost must be a finite number.");
  }

  const entryNotional = entryPrice * quantity * contractMultiplier;
  const exitNotional = exitPrice * quantity * contractMultiplier;
  const grossPnl = direction * (exitPrice - entryPrice) * quantity * contractMultiplier;
  const fees = entryNotional * entryFeeRate + exitNotional * exitFeeRate;
  const netPnl = grossPnl - fees - fundingCost;

  return { grossPnl, fees, fundingCost, netPnl, entryNotional, exitNotional };
}

/**
 * Simplified initial-margin estimate for a linear instrument.
 * Excludes maintenance margin, liquidation fees, funding and exchange-specific tiers.
 */
export function calculateRequiredMargin({ entryPrice, quantity, leverage, contractMultiplier = 1 }) {
  positive("entryPrice", entryPrice);
  positive("quantity", quantity);
  positive("leverage", leverage);
  positive("contractMultiplier", contractMultiplier);
  const notional = entryPrice * quantity * contractMultiplier;
  return { notional, requiredMargin: notional / leverage };
}

/**
 * Calculate pip value in the account currency.
 * quoteToAccountRate converts one unit of the pair's quote currency into account currency.
 */
export function calculateForexPipValue({
  lots,
  lotSize = 100_000,
  pipSize = 0.0001,
  quoteToAccountRate = 1,
}) {
  positive("lots", lots);
  positive("lotSize", lotSize);
  positive("pipSize", pipSize);
  positive("quoteToAccountRate", quoteToAccountRate);
  const pipValueQuote = lots * lotSize * pipSize;
  return {
    pipValueQuote,
    pipValueAccount: pipValueQuote * quoteToAccountRate,
  };
}

/** Calculate ATR as a percentage of a positive reference price. */
export function calculateAtrPercent({ atr, referencePrice }) {
  positive("atr", atr);
  positive("referencePrice", referencePrice);
  return (atr / referencePrice) * 100;
}

/** Calculate the weighted average entry price for spot/linear DCA fills. */
export function calculateDcaAverage({ positions }) {
  if (!Array.isArray(positions) || positions.length === 0) {
    throw new TypeError("positions must be a non-empty array.");
  }

  let totalQuantity = 0;
  let totalCost = 0;
  for (const [index, position] of positions.entries()) {
    if (!position || typeof position !== "object") {
      throw new TypeError("Each position must be an object.");
    }
    const price = positive("positions[" + index + "].price", position.price);
    const quantity = positive("positions[" + index + "].quantity", position.quantity);
    totalQuantity += quantity;
    totalCost += price * quantity;
  }

  return { totalQuantity, totalCost, averagePrice: totalCost / totalQuantity };
}
