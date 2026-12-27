import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAtrPercent,
  calculateDcaAverage,
  calculateForexPipValue,
  calculateLinearPnl,
  calculateLinearPositionSize,
  calculateRequiredMargin,
  calculateRiskReward,
} from "../src/lib/trading-calculators.mjs";

test("linear position size respects risk budget and quantity step", () => {
  const result = calculateLinearPositionSize({
    riskAmount: 100,
    entryPrice: 100,
    stopPrice: 90,
    quantityStep: 0.3,
    leverage: 5,
  });
  assert.equal(result.quantity, 9.9);
  assert.equal(result.estimatedRisk, 99);
  assert.equal(result.riskBudgetRemaining, 1);
  assert.equal(result.notional, 990);
  assert.equal(result.requiredMargin, 198);
});

test("linear position size rejects zero distance and min/max violations", () => {
  assert.throws(() => calculateLinearPositionSize({
    riskAmount: 100, entryPrice: 100, stopPrice: 100,
  }), /stop distance/);
  assert.throws(() => calculateLinearPositionSize({
    riskAmount: 1, entryPrice: 100, stopPrice: 99, minQuantity: 2,
  }), /below the instrument minimum/);
  assert.throws(() => calculateLinearPositionSize({
    riskAmount: 100, entryPrice: 100, stopPrice: 90, maxQuantity: 5,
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
    side: "long",
    entryPrice: 100,
    exitPrice: 110,
    quantity: 2,
    entryFeeRate: 0.001,
    exitFeeRate: 0.001,
    fundingCost: 0.1,
  });
  assert.equal(result.grossPnl, 20);
  assert.equal(result.fees, 0.42);
  assert.equal(result.netPnl, 19.48);
});

test("short PnL is positive when price falls", () => {
  const result = calculateLinearPnl({
    side: "short", entryPrice: 100, exitPrice: 90, quantity: 2,
  });
  assert.equal(result.grossPnl, 20);
  assert.equal(result.netPnl, 20);
});

test("required margin is a simplified notional/leverage calculation", () => {
  assert.deepEqual(calculateRequiredMargin({
    entryPrice: 100, quantity: 2, leverage: 5,
  }), { notional: 200, requiredMargin: 40 });
});

test("forex pip value converts quote currency into account currency", () => {
  assert.deepEqual(calculateForexPipValue({
    lots: 1, lotSize: 100_000, pipSize: 0.0001, quoteToAccountRate: 1.2,
  }), { pipValueQuote: 10, pipValueAccount: 12 });
});

test("ATR percentage and DCA weighted average are deterministic", () => {
  assert.equal(calculateAtrPercent({ atr: 2, referencePrice: 100 }), 2);
  const result = calculateDcaAverage({
    positions: [{ price: 100, quantity: 1 }, { price: 80, quantity: 2 }],
  });
  assert.equal(result.totalQuantity, 3);
  assert.equal(result.totalCost, 260);
  assert.ok(Math.abs(result.averagePrice - 86.6666666667) < 1e-9);
});

test("invalid inputs fail rather than returning misleading calculations", () => {
  assert.throws(() => calculateLinearPnl({
    side: "long", entryPrice: 10, exitPrice: 11, quantity: 1, entryFeeRate: -0.1,
  }), /entryFeeRate/);
  assert.throws(() => calculateForexPipValue({ lots: 1, quoteToAccountRate: 0 }), /quoteToAccountRate/);
  assert.throws(() => calculateDcaAverage({ positions: [] }), /non-empty array/);
  assert.throws(() => calculateRequiredMargin({
    entryPrice: 100, quantity: 1, leverage: 0,
  }), /leverage/);
});
