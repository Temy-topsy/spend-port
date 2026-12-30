"use client";

import { useState } from "react";
import { calculatePaymentFees, formatUsd } from "@/lib/fees";

export interface ActivityItem {
  id: string;
  vibed_tx_id?: string;
  type: "topup" | "purchase" | "decline" | "refund";
  merchant_name: string | null;
  amount_usd: number;
  status: string;
  decline_reason: string | null;
  created_at: string;
}

export interface FundingOrderItem {
  id: string;
  mode: "sandbox_instant" | "testnet_cctp_v2";
  source_chain: string;
  source_token: string;
  amount_usd: number;
  quote_payload?: Record<string, unknown> | null;
  vibed_payment_id?: string | null;
  source_tx_hash: string | null;
  solana_tx_hash: string | null;
  status: string;
  created_at: string;
}

interface ActivityFeedProps {
  transactions: ActivityItem[];
  fundingOrders?: FundingOrderItem[];
  cardType?: "online" | "standard";
}

type FilterTab = "all" | "money_in" | "purchases" | "declined";

interface UnifiedRow {
  key: string;
  kind: "money_in" | "purchase" | "decline";
  title: string;
  subtitle: string;
  timestamp: string;
  createdAtMs: number;
  amountUsd: number;
  proofUrl?: string;
  proofLabel?: string;
  detailRef?: string;
  statusLabel: string;
}

function formatChainName(chain: string): string {
  switch (chain) {
    case "base_sepolia":
      return "Base Sepolia";
    case "base":
      return "Base";
    case "tron":
      return "Tron";
    case "arbitrum":
      return "Arbitrum";
    case "polygon":
      return "Polygon";
    case "solana":
      return "Solana";
    default:
      return chain;
  }
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  if (isToday) return `Today, ${time}`;
  const day = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return `${day}, ${time}`;
}

export function ActivityFeed({
  transactions,
  fundingOrders = [],
  cardType = "online",
}: ActivityFeedProps) {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  // Merge funding orders (money in) + card transactions (deduplicating payment_ topups)
  const orderPaymentIds = new Set(
    fundingOrders
      .map((o) => (o.vibed_payment_id ? `payment_${o.vibed_payment_id}` : null))
      .filter(Boolean)
  );

  const orderRows: UnifiedRow[] = fundingOrders.map((order) => {
    const fees = calculatePaymentFees({
      amountUsd: Number(order.amount_usd),
      cardType,
      isFirstPayment: false,
    });
    const proofUrl = order.solana_tx_hash
      ? `https://explorer.solana.com/tx/${order.solana_tx_hash}?cluster=devnet`
      : order.source_tx_hash
        ? `https://sepolia.basescan.org/tx/${order.source_tx_hash}`
        : undefined;

    return {
      key: `order-${order.id}`,
      kind: "money_in",
      title: `Payment from ${formatChainName(order.source_chain)}`,
      subtitle: `${fees.totalPayUsd.toFixed(2)} ${order.source_token} sent, ${formatUsd(fees.loadFeeUsd)} load fee`,
      timestamp: formatWhen(order.created_at),
      createdAtMs: new Date(order.created_at).getTime(),
      amountUsd: Number(order.amount_usd),
      proofUrl,
      proofLabel: order.solana_tx_hash
        ? "View on Solana explorer"
        : "View on BaseScan",
      detailRef: order.vibed_payment_id || order.id,
      statusLabel:
        order.status === "completed"
          ? "Completed"
          : order.status === "failed"
            ? "Failed"
            : "Processing",
    };
  });

  const txRows: UnifiedRow[] = transactions
    .filter((tx) => !tx.vibed_tx_id || !orderPaymentIds.has(tx.vibed_tx_id))
    .map((tx) => {
      const isDecline = tx.type === "decline";
      const isCredit = tx.type === "topup" || tx.type === "refund";
      return {
        key: `tx-${tx.id}`,
        kind: isDecline ? "decline" : isCredit ? "money_in" : "purchase",
        title: tx.merchant_name || (isCredit ? "Card load" : "Card purchase"),
        subtitle: isDecline
          ? `Declined: ${tx.decline_reason || "more than your balance"}`
          : isCredit
            ? tx.type === "refund"
              ? "Refund"
              : "Card top-up"
            : "Online purchase",
        timestamp: formatWhen(tx.created_at),
        createdAtMs: new Date(tx.created_at).getTime(),
        amountUsd: Math.abs(Number(tx.amount_usd)),
        detailRef: tx.vibed_tx_id || tx.id,
        statusLabel: tx.status,
      };
    });

  const allRows = [...orderRows, ...txRows].sort(
    (a, b) => b.createdAtMs - a.createdAtMs
  );

  const visibleRows = allRows.filter((row) => {
    if (filter === "all") return true;
    if (filter === "money_in") return row.kind === "money_in";
    if (filter === "purchases") return row.kind === "purchase";
    return row.kind === "decline";
  });

  const tabs: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: "All" },
    { id: "money_in", label: "Money in" },
    { id: "purchases", label: "Purchases" },
    { id: "declined", label: "Declined" },
  ];

  return (
    <section
      aria-label="Activity"
      className="flex flex-col gap-5 rounded-[14px] border border-[#E3E4EA] bg-[#FFFFFF] px-5 pb-3 pt-6 sm:px-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-[22px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
          Activity
        </h2>

        <div
          role="group"
          aria-label="Filter activity"
          className="flex flex-wrap gap-1"
        >
          {tabs.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(t.id)}
                className={`min-h-[44px] rounded-[10px] px-3 text-[15px] font-semibold whitespace-nowrap sm:px-3.5 ${
                  active
                    ? "bg-[#0A0A0A] text-[#F9F9F9]"
                    : "bg-transparent text-[#5B5D6B] hover:bg-[#F1F1F5] hover:text-[#0A0A0A]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#E3E4EA] py-10 text-center text-[15px] text-[#5B5D6B]">
          No activity in this filter yet.
        </div>
      ) : (
        <div className="divide-y divide-[#E3E4EA]">
          {visibleRows.map((row) => {
            const isOpen = expandedKey === row.key;
            return (
              <div key={row.key}>
                <div className="flex items-start justify-between gap-3 py-3.5 sm:items-center">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : row.key)}
                    className="flex min-w-0 flex-1 items-start gap-3.5 border-0 bg-transparent p-0 text-left sm:items-center"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
                        row.kind === "money_in"
                          ? "bg-[#ECEDFF] text-[#343BD6]"
                          : row.kind === "decline"
                            ? "bg-[#FDECEE] text-[#B4232F]"
                            : "bg-[#F1F1F5] text-[#0A0A0A]"
                      }`}
                    >
                      {row.kind === "money_in" ? (
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M10 4v12M5 11l5 5 5-5" />
                        </svg>
                      ) : row.kind === "decline" ? (
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
                        </svg>
                      ) : (
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4.5 7h11l-.8 9.5H5.3L4.5 7zM7.2 7V5.8a2.8 2.8 0 0 1 5.6 0V7" />
                        </svg>
                      )}
                    </span>

                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <strong className="truncate text-[16px] font-semibold text-[#0A0A0A]">
                        {row.title}
                      </strong>
                      <span
                        className={`text-[15px] leading-[1.4] ${
                          row.kind === "decline"
                            ? "text-[#B4232F]"
                            : "text-[#5B5D6B]"
                        }`}
                      >
                        {row.subtitle}
                      </span>
                      <span className="text-[15px] tabular-nums text-[#5B5D6B] sm:hidden">
                        {row.timestamp}
                      </span>
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-4">
                    <span className="hidden text-[15px] tabular-nums text-[#5B5D6B] sm:inline">
                      {row.timestamp}
                    </span>

                    <span
                      className={`min-w-[84px] text-right text-[16px] font-semibold tabular-nums whitespace-nowrap ${
                        row.kind === "money_in"
                          ? "text-[#343BD6]"
                          : row.kind === "decline"
                            ? "text-[#5B5D6B] line-through"
                            : "text-[#0A0A0A]"
                      }`}
                    >
                      {row.kind === "money_in"
                        ? formatUsd(row.amountUsd, { signed: true })
                        : row.kind === "decline"
                          ? formatUsd(row.amountUsd)
                          : formatUsd(-row.amountUsd, { signed: true })}
                    </span>

                    {row.proofUrl ? (
                      <a
                        href={row.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={row.proofLabel ?? "View explorer proof"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-[#343BD6] hover:bg-[#F1F1F5]"
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M8 4.5H5.5a1.5 1.5 0 0 0-1.5 1.5v8.5A1.5 1.5 0 0 0 5.5 16H14a1.5 1.5 0 0 0 1.5-1.5V12M11.5 4H16v4.5M16 4l-7 7" />
                        </svg>
                      </a>
                    ) : null}
                  </div>
                </div>

                {isOpen ? (
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#F9F9F9] px-4 py-3 text-[14px] text-[#5B5D6B]">
                    <span>
                      Status:{" "}
                      <strong className="font-semibold text-[#0A0A0A]">
                        {row.statusLabel}
                      </strong>
                    </span>
                    {row.detailRef ? (
                      <span className="truncate font-mono text-[13px]">
                        Ref: {row.detailRef}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
