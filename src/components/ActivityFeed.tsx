import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
} from "lucide-react";

export interface ActivityItem {
  id: string;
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
  source_tx_hash: string | null;
  solana_tx_hash: string | null;
  status: string;
  created_at: string;
}

interface ActivityFeedProps {
  transactions: ActivityItem[];
  fundingOrders?: FundingOrderItem[];
}

export function ActivityFeed({
  transactions,
  fundingOrders = [],
}: ActivityFeedProps) {
  const onChainOrders = fundingOrders.filter(
    (o) => o.source_tx_hash || o.solana_tx_hash
  );

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-medium text-zinc-900">Activity</h2>
        <span className="font-mono text-xs tabular-nums text-zinc-400">
          {transactions.length + onChainOrders.length} events
        </span>
      </div>

      {onChainOrders.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            On-Chain CCTP V2 Deposits
          </div>
          {onChainOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs"
            >
              <div>
                <div className="font-medium text-zinc-900">
                  {order.source_chain} {order.source_token} → Solana USDC
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-500">
                  {order.source_tx_hash ? (
                    <a
                      href={`https://sepolia.basescan.org/tx/${order.source_tx_hash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-700 underline hover:text-zinc-950"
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
                      className="inline-flex items-center gap-1 text-zinc-700 underline hover:text-zinc-950"
                    >
                      Solana Explorer (Devnet)
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="font-medium text-emerald-600">
                  +${Number(order.amount_usd).toFixed(2)}
                </div>
                <div className="text-[11px] text-zinc-400">{order.status}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {transactions.length === 0 && onChainOrders.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-500">
          No card activity yet. Fund your card or simulate a purchase above.
        </div>
      ) : transactions.length > 0 ? (
        <ul className="mt-4 divide-y divide-zinc-100">
          {transactions.map((tx) => {
            const isCredit = tx.type === "topup" || tx.type === "refund";
            const isDecline = tx.type === "decline";

            return (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-3 py-3"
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
                        {new Date(tx.created_at).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {tx.decline_reason ? (
                        <span className="text-red-600">
                          Declined: {tx.decline_reason}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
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
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
