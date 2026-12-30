"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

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

function extractBridgeFee(quotePayload?: Record<string, unknown> | null): number {
  if (!quotePayload) return 0;
  const estimate = quotePayload.estimate as Record<string, unknown> | undefined;
  if (estimate) {
    const fromUsd = Number(estimate.fromAmountUsd ?? 0);
    const toUsd = Number(estimate.toAmountUsd ?? 0);
    if (fromUsd > 0 && toUsd > 0) {
      return Math.max(0, Number((fromUsd - toUsd).toFixed(2)));
    }
  }
  return 0;
}

function formatChainLabel(chain: string): string {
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

export function ActivityFeed({
  transactions,
  fundingOrders = [],
  cardType = "online",
}: ActivityFeedProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | "payments" | "card">("all");

  const showPayments = tab === "all" || tab === "payments";
  const showCardTxs = tab === "all" || tab === "card";
  const totalCount = fundingOrders.length + transactions.length;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-zinc-900">
            Transaction &amp; Payment History
          </h2>
          <p className="text-xs text-zinc-500">
            Click any entry to view fee breakdown, payment IDs, and
            confirmation links.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-xs">
            {(
              [
                { id: "all", label: `All (${totalCount})` },
                { id: "payments", label: `Deposits (${fundingOrders.length})` },
                { id: "card", label: `Card (${transactions.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTab(opt.id)}
                className={`min-h-[30px] rounded-md px-2.5 py-1 font-medium transition-colors ${
                  tab === opt.id
                    ? "bg-white text-zinc-950 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-500">
          No payments or card activity yet. Fund your card or simulate a
          purchase above.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {showPayments && fundingOrders.length > 0 ? (
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Funding Payments ({fundingOrders.length})
              </div>
              <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                {fundingOrders.map((order) => {
                  const rowKey = `order-${order.id}`;
                  const isOpen = expandedId === rowKey;
                  const amount = Number(order.amount_usd);
                  const vibedLoadFee =
                    cardType === "standard"
                      ? Number((amount * 0.03).toFixed(2))
                      : Number((amount * 0.038 + 0.1).toFixed(2));
                  const bridgeFee = extractBridgeFee(order.quote_payload);

                  return (
                    <div key={order.id} className="bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isOpen ? null : rowKey)
                        }
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-zinc-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
                            <ArrowDownLeft className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-zinc-900">
                              {formatChainLabel(order.source_chain)}{" "}
                              {order.source_token} → Solana USDC
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                              <span>
                                {new Date(order.created_at).toLocaleString(
                                  undefined,
                                  {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </span>
                              <span>•</span>
                              <span>
                                {order.mode === "testnet_cctp_v2"
                                  ? "CCTP V2 Testnet"
                                  : "Instant Sandbox"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <div className="text-right font-mono tabular-nums">
                            <div className="text-sm font-medium text-emerald-600">
                              +${amount.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {order.status}
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-zinc-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-zinc-400" />
                          )}
                        </div>
                      </button>

                      {isOpen ? (
                        <div className="space-y-2 border-t border-zinc-100 bg-zinc-50 px-4 py-3 text-xs">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="flex justify-between gap-2">
                              <span className="text-zinc-500">Card Credited</span>
                              <span className="font-mono tabular-nums text-zinc-900">
                                ${amount.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-zinc-500">
                                Est. Vibed Load Fee
                              </span>
                              <span className="font-mono tabular-nums text-zinc-900">
                                ${vibedLoadFee.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-zinc-500">
                                Est. Bridge Fee
                              </span>
                              <span className="font-mono tabular-nums text-zinc-900">
                                ${bridgeFee.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-zinc-500">Status</span>
                              <span className="font-mono text-zinc-900">
                                {order.status}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-1 border-t border-zinc-200 pt-2 font-mono text-[11px] text-zinc-500">
                            <div className="truncate">
                              Order ID: {order.id}
                            </div>
                            {order.vibed_payment_id ? (
                              <div className="truncate">
                                Vibed Payment ID: {order.vibed_payment_id}
                              </div>
                            ) : null}
                          </div>

                          {order.source_tx_hash || order.solana_tx_hash ? (
                            <div className="flex flex-wrap gap-3 pt-1 font-mono text-[11px]">
                              {order.source_tx_hash ? (
                                <a
                                  href={`https://sepolia.basescan.org/tx/${order.source_tx_hash}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-zinc-800 underline hover:text-zinc-950"
                                >
                                  BaseScan (Sepolia)
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : null}
                              {order.solana_tx_hash ? (
                                <a
                                  href={`https://explorer.solana.com/tx/${order.solana_tx_hash}?cluster=devnet`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-zinc-800 underline hover:text-zinc-950"
                                >
                                  Solana Explorer (Devnet)
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {showCardTxs && transactions.length > 0 ? (
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Card Ledger ({transactions.length})
              </div>
              <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                {transactions.map((tx) => {
                  const rowKey = `tx-${tx.id}`;
                  const isOpen = expandedId === rowKey;
                  const isCredit = tx.type === "topup" || tx.type === "refund";
                  const isDecline = tx.type === "decline";

                  return (
                    <div key={tx.id} className="bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isOpen ? null : rowKey)
                        }
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-zinc-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                              isDecline
                                ? "border-red-200 bg-red-50 text-red-600"
                                : isCredit
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                                  : "border-zinc-200 bg-zinc-50 text-zinc-700"
                            }`}
                          >
                            {isDecline ? (
                              <AlertCircle className="h-4 w-4" />
                            ) : isCredit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-zinc-900">
                              {tx.merchant_name || tx.type}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-400">
                              <span>
                                {new Date(tx.created_at).toLocaleString(
                                  undefined,
                                  {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </span>
                              {tx.decline_reason ? (
                                <span className="text-red-600">
                                  Declined: {tx.decline_reason}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <div className="text-right">
                            <div
                              className={`font-mono text-sm font-medium tabular-nums ${
                                isDecline
                                  ? "text-red-600"
                                  : isCredit
                                    ? "text-emerald-600"
                                    : "text-zinc-900"
                              }`}
                            >
                              {isCredit ? "+" : "-"}$
                              {Math.abs(Number(tx.amount_usd)).toFixed(2)}
                            </div>
                            <div className="font-mono text-[11px] text-zinc-400">
                              {tx.status}
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-zinc-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-zinc-400" />
                          )}
                        </div>
                      </button>

                      {isOpen ? (
                        <div className="space-y-1.5 border-t border-zinc-100 bg-zinc-50 px-4 py-3 font-mono text-[11px] text-zinc-600">
                          <div className="flex justify-between gap-2">
                            <span>Type</span>
                            <span className="text-zinc-900">{tx.type}</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>Status</span>
                            <span className="text-zinc-900">{tx.status}</span>
                          </div>
                          {tx.decline_reason ? (
                            <div className="flex justify-between gap-2">
                              <span>Decline Reason</span>
                              <span className="text-red-600">
                                {tx.decline_reason}
                              </span>
                            </div>
                          ) : null}
                          {tx.vibed_tx_id ? (
                            <div className="truncate text-zinc-500">
                              Vibed Tx ID: {tx.vibed_tx_id}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
