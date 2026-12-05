import { storeMoney } from './money.js';

/** Must match orderEngine / orderController fee. */
export const SPOT_FEE_RATE = 0.001;

export function orderCostUsdt(unitPriceUsdt, quantity, { feeRate = SPOT_FEE_RATE } = {}) {
  const notional = Number(unitPriceUsdt) * Number(quantity);
  const fee = storeMoney(notional * feeRate);
  return storeMoney(notional + fee);
}

/** Max buy qty that fits tradeable USDT (floored to 8 dp — never rounds up or exceeds balance). */
export function maxBuyQuantity(tradeableUsdt, unitPriceUsdt, { feeRate = SPOT_FEE_RATE } = {}) {
  const bal = storeMoney(tradeableUsdt);
  const px = Number(unitPriceUsdt);
  if (!(bal > 0) || !(Number.isFinite(px) && px > 0)) return 0;
  const raw = bal / (px * (1 + feeRate));
  let qty = storeMoney(Math.floor(raw * 1e8) / 1e8);
  // Guard against 8-dp fee/cost rounding pushing total cost 1e-8 above balance
  while (qty > 0 && orderCostUsdt(px, qty, { feeRate }) > bal) {
    qty = storeMoney(qty - 1e-8);
  }
  return qty > 0 ? qty : 0;
}
