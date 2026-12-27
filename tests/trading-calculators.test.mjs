import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAtrPercent,
  calculateCompoundGrowth,
  calculateDcaAverage,
  calculateForexPipValue,
  calculateLinearLiquidationPrice,
  calculateLinearPnl,
  calculateLinearPositionSize,
  calculateRequiredMargin,
  calculateRiskReward,
} from "../src/lib/trading-calculators.mjs";

const approx = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, actual + " is not close to " + expected);

test("linear position size respects risk budget and quantity step", () => {
  const result = calculateLinearPositionSize({
    side: "long", riskAmount: 100, entryPrice: 100, stopPrice: 90,
    quantityStep: 0.3, leverage: 5,
  });
  approx(result.quantity, 9.9);
  approx(result.estimatedRisk, 99);
  approx(result.riskBudgetRemaining, 1);
  approx(result.notional, 990);
  approx(result.requiredMargin, 198);
});

test("linear position size rejects wrong-side stops and min/max violations", () => {
  assert.throws(() => calculateLinearPositionSize({
    side: "long", riskAmount: 100, entryPrice: 100, stopPrice: 100,
  }), /below entryPrice/);
  assert.throws(() => calculateLinearPositionSize({
    side: "short", riskAmount: 100, entryPrice: 100, stopPrice: 99,
  }), /above entryPrice/);
  assert.throws(() => calculateLinearPositionSize({
    side: "long", riskAmount: 1, entryPrice: 100, stopPrice: 99, minQuantity: 2,
  }), /below the instrument minimum/);
  assert.throws(() => calculateLinearPositionSize({
    side: "long", riskAmount: 100, entryPrice: 100, stopPrice: 90, maxQuantity: 5,
  }), /exceeds the instrument maximum/);
});

test("risk/reward handles long and short scenarios", () => {
  assert.deepEqual(calculateRiskReward({
    side: "long", entryPrice: 100, stopPrice: 95, targetPrice: 110,
  }), { riskPerUnit: 5, rewardPerUnit: 10, ratio: 2 });
  assert.deepEqual(calculateRiskReward({
    side: "short", entryPrice: 100, stopPrice: 105, targetPrice: 90,
  }), { riskPerUnit: 5, rewardPerUnit: 10, ratio: 2 });
  assert.throws(() => calculateRiskReward({
    side: "long", entryPrice: 100, stopPrice: 105, targetPrice: 110,
  }), /risk distance/);
});

test("linear PnL includes entry/exit fees and funding", () => {
  const result = calculateLinearPnl({
    side: "long", entryPrice: 100, exitPrice: 110, quantity: 2,
    entryFeeRate: 0.001, exitFeeRate: 0.001, fundingCost: 0.1,
  });
  approx(result.grossPnl, 20);
  approx(result.fees, 0.42);
  approx(result.netPnl, 19.48);
});

test("short PnL is positive when price falls", () => {
  const result = calculateLinearPnl({
    side: "short", entryPrice: 100, exitPrice: 90, quantity: 2,
  });
  approx(result.grossPnl, 20);
  approx(result.netPnl, 20);
});

test("required margin is a simplified notional/leverage calculation", () => {
  assert.deepEqual(calculateRequiredMargin({
    entryPrice: 100, quantity: 2, leverage: 5,
  }), { notional: 200, requiredMargin: 40 });
});

test("isolated liquidation estimate requires maintenance margin assumptions", () => {
  const long = calculateLinearLiquidationPrice({
    side: "long", entryPrice: 100, leverage: 5, maintenanceMarginRate: 0.005,
  });
  const short = calculateLinearLiquidationPrice({
    side: "short", entryPrice: 100, leverage: 5, maintenanceMarginRate: 0.005,
  });
  approx(long.liquidationPrice, 80 / 0.995);
  approx(short.liquidationPrice, 120 / 1.005);
  assert.throws(() => calculateLinearLiquidationPrice({
    side: "long", entryPrice: 100, leverage: 5,
  }), /maintenanceMarginRate/);
});

test("forex pip value requires explicit quote-to-account conversion", () => {
  assert.deepEqual(calculateForexPipValue({
    lots: 1, lotSize: 100_000, pipSize: 0.0001, quoteToAccountRate: 1.2,
  }), { pipValueQuote: 10, pipValueAccount: 12 });
  assert.throws(() => calculateForexPipValue({ lots: 1 }), /quoteToAccountRate/);
});

test("ATR percentage and DCA weighted average are deterministic", () => {
  assert.equal(calculateAtrPercent({ atr: 2, referencePrice: 100 }), 2);
  assert.equal(calculateAtrPercent({ atr: 0, referencePrice: 100 }), 0);
  const result = calculateDcaAverage({
    positions: [{ price: 100, quantity: 1 }, { price: 80, quantity: 2 }],
  });
  assert.equal(result.totalQuantity, 3);
  assert.equal(result.totalCost, 260);
  approx(result.averagePrice, 86.6666666667);
});

test("compound growth handles periodic contributions and zero return", () => {
  const end = calculateCompoundGrowth({
    principal: 1000, contributionPerPeriod: 100, ratePerPeriod: 0.01, periods: 12,
  });
  const beginning = calculateCompoundGrowth({
    principal: 1000, contributionPerPeriod: 100, ratePerPeriod: 0.01,
    periods: 12, contributionTiming: "beginning",
  });
  approx(end.futureValue, 1000 * (1.01 ** 12) + 100 * (((1.01 ** 12) - 1) / 0.01));
  approx(beginning.futureValue, end.futureValue + 100 * (((1.01 ** 12) - 1) / 0.01) * 0.01);
  const zero = calculateCompoundGrowth({
    principal: 1000, contributionPerPeriod: 100, ratePerPeriod: 0, periods: 12,
  });
  assert.equal(zero.futureValue, 2200);
  assert.equal(zero.growth, 0);
});

test("invalid inputs fail rather than returning misleading calculations", () => {
  assert.throws(() => calculateLinearPnl({
    side: "long", entryPrice: 10, exitPrice: 11, quantity: 1, entryFeeRate: -0.1,
  }), /entryFeeRate/);
  assert.throws(() => calculateForexPipValue({
    lots: 1, quoteToAccountRate: 0,
  }), /quoteToAccountRate/);
  assert.throws(() => calculateDcaAverage({ positions: [] }), /non-empty array/);
  assert.throws(() => calculateRequiredMargin({
    entryPrice: 100, quantity: 1, leverage: 0,
  }), /leverage/);
  assert.throws(() => calculateCompoundGrowth({
    principal: 100, ratePerPeriod: -1, periods: 12,
  }), /greater than -1/);
});
