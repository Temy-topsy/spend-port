/**
 * Single source of truth for SpendPort & Vibed Cards API fee math.
 * Matches Vibed's real POST /api/v1/payments policy:
 *  - `amountUsd` is the exact USD amount that lands on the virtual card.
 *  - Card issuance (one-time) + Vibed load fee + cross-chain bridge fee
 *    are calculated transparently on top so minimum loads ($10 first / $9 reload)
 *    always land cleanly on the card.
 */

export type CardTier = "online" | "standard";

export const CARD_FEES = {
  online: {
    issueUsd: 10.05,
    loadPercent: 0.038,
    loadFixedUsd: 0.1,
    loadRateLabel: "3.8% + $0.10",
  },
  standard: {
    issueUsd: 20.1,
    loadPercent: 0.03,
    loadFixedUsd: 0,
    loadRateLabel: "3.0%",
  },
} as const;

export const MIN_FIRST_LOAD_USD = 10;
export const MIN_RELOAD_USD = 9;
export const MAX_LOAD_USD = 5000;

export interface PaymentFeeBreakdown {
  cardType: CardTier;
  isFirstPayment: boolean;
  landsOnCardUsd: number;
  cardIssueFeeUsd: number;
  loadFeeUsd: number;
  bridgeFeeUsd: number;
  totalFeesUsd: number;
  totalPayUsd: number;
  minAmountUsd: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculatePaymentFees(params: {
  amountUsd: number;
  cardType: CardTier;
  isFirstPayment: boolean;
  bridgeFeeUsd?: number;
}): PaymentFeeBreakdown {
  const { amountUsd, cardType, isFirstPayment, bridgeFeeUsd = 0 } = params;
  const safeAmount = Number.isFinite(amountUsd) && amountUsd > 0 ? amountUsd : 0;
  const safeBridge =
    Number.isFinite(bridgeFeeUsd) && bridgeFeeUsd > 0 ? bridgeFeeUsd : 0;

  const tier = CARD_FEES[cardType];
  const cardIssueFeeUsd = isFirstPayment ? tier.issueUsd : 0;
  const loadFeeUsd =
    safeAmount > 0
      ? round2(safeAmount * tier.loadPercent + tier.loadFixedUsd)
      : 0;
  const totalFeesUsd = round2(cardIssueFeeUsd + loadFeeUsd + safeBridge);
  const totalPayUsd = round2(safeAmount + totalFeesUsd);

  return {
    cardType,
    isFirstPayment,
    landsOnCardUsd: round2(safeAmount),
    cardIssueFeeUsd,
    loadFeeUsd,
    bridgeFeeUsd: round2(safeBridge),
    totalFeesUsd,
    totalPayUsd,
    minAmountUsd: isFirstPayment ? MIN_FIRST_LOAD_USD : MIN_RELOAD_USD,
  };
}

export function formatUsd(
  amount: number,
  options?: { signed?: boolean }
): string {
  const abs = Math.abs(amount).toFixed(2);
  if (options?.signed) {
    if (amount > 0) return `+$${abs}`;
    if (amount < 0) return `−$${abs}`;
  }
  return `$${abs}`;
}
