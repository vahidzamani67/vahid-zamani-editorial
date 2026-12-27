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
  return Number(((units * step * scale) / scale).toPrecision(15));
}

/**
 * Calculate position size for a linear instrument.
 * riskAmount and returned monetary values use the same quote/account currency.
 * Fees, slippage, funding, maintenance margin and inverse contracts are excluded.
 */
export function calculateLinearPositionSize({
  side,
  riskAmount,
  entryPrice,
  stopPrice,
  contractMultiplier = 1,
  quantityStep = 0,
  minQuantity = 0,
  maxQuantity = Number.POSITIVE_INFINITY,
  leverage,
}) {
  const direction = sideValue(side);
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

  if (direction === 1 && stopPrice >= entryPrice) {
    throw new RangeError("For a long position, stopPrice must be below entryPrice.");
  }
  if (direction === -1 && stopPrice <= entryPrice) {
    throw new RangeError("For a short position, stopPrice must be above entryPrice.");
  }

  const distance = Math.abs(entryPrice - stopPrice);
  positive("stop distance", distance);

  const riskPerUnit = positive("risk per unit", distance * contractMultiplier);
  const rawQuantity = riskAmount / riskPerUnit;
  const quantity = floorToStep(rawQuantity, quantityStep);

  if (quantity <= 0 || quantity + EPSILON < minQuantity) {
    throw new RangeError("Calculated quantity is below the instrument minimum.");
  }
  if (quantity - EPSILON > maxQuantity) {
    throw new RangeError("Calculated quantity exceeds the instrument maximum.");
  }

  const estimatedRisk = quantity * riskPerUnit;
  const notional = positive("notional", quantity * entryPrice * contractMultiplier);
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

  if (![entryNotional, exitNotional, grossPnl, fees, netPnl].every(Number.isFinite)) {
    throw new RangeError("Calculated PnL exceeds the supported numeric range.");
  }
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
  const notional = positive("notional", entryPrice * quantity * contractMultiplier);
  return { notional, requiredMargin: notional / leverage };
}

/**
 * Simplified isolated-margin liquidation estimate for a linear contract.
 * Requires the applicable maintenance-margin rate. Excludes fees, funding,
 * tier changes, cross collateral and exchange-specific liquidation rules.
 */
export function calculateLinearLiquidationPrice({
  side,
  entryPrice,
  leverage,
  maintenanceMarginRate,
  extraMarginPerUnit = 0,
}) {
  const direction = sideValue(side);
  positive("entryPrice", entryPrice);
  positive("leverage", leverage);
  if (leverage < 1) throw new RangeError("leverage must be at least 1.");
  nonNegative("maintenanceMarginRate", maintenanceMarginRate);
  if (maintenanceMarginRate >= 1) {
    throw new RangeError("maintenanceMarginRate must be less than 1.");
  }
  nonNegative("extraMarginPerUnit", extraMarginPerUnit);

  const numerator = direction === 1
    ? entryPrice * (1 - 1 / leverage) - extraMarginPerUnit
    : entryPrice * (1 + 1 / leverage) + extraMarginPerUnit;
  const denominator = direction === 1
    ? 1 - maintenanceMarginRate
    : 1 + maintenanceMarginRate;
  const liquidationPrice = numerator / denominator;
  positive("liquidationPrice", liquidationPrice);

  if (direction === 1 && liquidationPrice >= entryPrice) {
    throw new RangeError("The assumptions do not produce a valid long liquidation price.");
  }
  if (direction === -1 && liquidationPrice <= entryPrice) {
    throw new RangeError("The assumptions do not produce a valid short liquidation price.");
  }

  return {
    liquidationPrice,
    assumptions: "Simplified isolated linear estimate; verify exchange maintenance tiers, fees and funding.",
  };
}

/**
 * Calculate pip value in the account currency.
 * quoteToAccountRate converts one unit of the pair's quote currency into account currency.
 * Supply 1 only when the account currency is the pair's quote currency.
 */
export function calculateForexPipValue({
  lots,
  lotSize = 100_000,
  pipSize = 0.0001,
  quoteToAccountRate,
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
  nonNegative("atr", atr);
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
  if (!Number.isFinite(totalQuantity) || !Number.isFinite(totalCost)) {
    throw new RangeError("DCA totals exceed the supported numeric range.");
  }

  return { totalQuantity, totalCost, averagePrice: totalCost / totalQuantity };
}

/**
 * Calculate compounded growth with optional end- or beginning-of-period contributions.
 * ratePerPeriod is a decimal (0.01 = 1% per period); periods must be a non-negative integer.
 */
export function calculateCompoundGrowth({
  principal,
  contributionPerPeriod = 0,
  ratePerPeriod,
  periods,
  contributionTiming = "end",
}) {
  positive("principal", principal);
  nonNegative("contributionPerPeriod", contributionPerPeriod);
  if (!Number.isFinite(ratePerPeriod) || ratePerPeriod <= -1) {
    throw new RangeError("ratePerPeriod must be finite and greater than -1.");
  }
  if (!Number.isInteger(periods) || periods < 0) {
    throw new RangeError("periods must be a non-negative integer.");
  }
  if (contributionTiming !== "end" && contributionTiming !== "beginning") {
    throw new TypeError('contributionTiming must be "end" or "beginning".');
  }

  const factor = (1 + ratePerPeriod) ** periods;
  const contributionFactor = ratePerPeriod === 0
    ? periods
    : ((factor - 1) / ratePerPeriod) * (contributionTiming === "beginning" ? 1 + ratePerPeriod : 1);
  const futureValue = principal * factor + contributionPerPeriod * contributionFactor;
  const totalContributions = principal + contributionPerPeriod * periods;

  if (![factor, futureValue, totalContributions].every(Number.isFinite)) {
    throw new RangeError("Compound-growth result exceeds the supported numeric range.");
  }

  return {
    futureValue,
    totalContributions,
    growth: futureValue - totalContributions,
    periods,
    contributionTiming,
  };
}
