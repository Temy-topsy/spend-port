"use client";

import { useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Unlock,
  XCircle,
} from "lucide-react";
import type { CardRecord } from "./VirtualCardDisplay";

interface SandboxControlBarProps {
  card: CardRecord;
  onRefresh: () => Promise<void> | void;
}

export function SandboxControlBar({ card, onRefresh }: SandboxControlBarProps) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState("25");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [walletInfo, setWalletInfo] = useState<{
    status: string;
    wallet_link?: string;
  } | null>(null);

  async function runAction(
    actionKey: string,
    fn: () => Promise<{ ok: boolean; text: string }>
  ) {
    setBusyAction(actionKey);
    setMessage(null);
    try {
      const result = await fn();
      setMessage({
        type: result.ok ? "success" : "error",
        text: result.text,
      });
      await onRefresh();
    } catch {
      setMessage({ type: "error", text: "Unexpected network error" });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFundSandbox() {
    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 9) {
      setMessage({
        type: "error",
        text: "Enter an amount of at least $10 (first load) or $9 (top-up).",
      });
      return;
    }

    await runAction("fund", async () => {
      const initRes = await fetch("/api/pay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: card.id,
          amountUsd: parsedAmount,
          sourceChain: "solana",
          sourceToken: "USDC",
          mode: "sandbox_instant",
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) {
        return {
          ok: false,
          text: initJson?.error?.message ?? "Failed to initiate payment",
        };
      }

      const compRes = await fetch("/api/pay/complete-sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: initJson.order.id }),
      });
      const compJson = await compRes.json();
      if (!compRes.ok) {
        return {
          ok: false,
          text: compJson?.error?.message ?? "Failed to settle sandbox payment",
        };
      }

      return {
        ok: true,
        text: `Sandbox payment settled for $${parsedAmount.toFixed(2)}.`,
      };
    });
  }

  async function handleActivate() {
    await runAction("activate", async () => {
      const res = await fetch(`/api/cards/${card.id}/sandbox/activate`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          text: json?.error?.message ?? "Failed to activate card",
        };
      }
      return { ok: true, text: "Card activated and ready for spend." };
    });
  }

  async function handleSimulateTx(
    amount_usd: number,
    merchant: string,
    outcome: "approved" | "declined"
  ) {
    await runAction(`tx-${outcome}`, async () => {
      const res = await fetch(`/api/cards/${card.id}/sandbox/simulate-tx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount_usd, merchant, outcome }),
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          text: json?.error?.message ?? "Transaction simulation failed",
        };
      }
      return {
        ok: true,
        text: `Simulated $${amount_usd.toFixed(2)} at ${merchant} (${outcome}).`,
      };
    });
  }

  async function handleWalletCode() {
    await runAction("wallet", async () => {
      const res = await fetch(`/api/cards/${card.id}/wallet-code`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          text: json?.error?.message ?? "Failed to get wallet provisioning code",
        };
      }
      setWalletInfo({
        status: json.status,
        wallet_link: json.wallet_link,
      });
      return {
        ok: true,
        text:
          json.status === "link"
            ? "Apple / Google Pay link generated."
            : "Manual wallet provisioning required for this card.",
      };
    });
  }

  async function handleControl(action: "freeze" | "unfreeze" | "close") {
    await runAction(`ctrl-${action}`, async () => {
      const res = await fetch(`/api/cards/${card.id}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          text: json?.error?.message ?? `Failed to ${action} card`,
        };
      }
      return { ok: true, text: `Card ${action}d.` };
    });
  }

  async function handleReset() {
    await runAction("reset", async () => {
      setWalletInfo(null);
      const res = await fetch("/api/sandbox/reset", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          text: json?.error?.message ?? "Failed to reset sandbox",
        };
      }
      return { ok: true, text: "Sandbox state reset to clean initial state." };
    });
  }

  const isIssued = Boolean(card.vibed_card_id);
  const isFrozen = card.status === "frozen";
  const isClosed = card.status === "closed";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-medium text-zinc-900">
            Sandbox Controls
          </h2>
          <p className="text-xs text-zinc-500">
            Execute real Vibed Sandbox endpoints (`vbd_test_`) and observe
            verified webhooks.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={busyAction !== null}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          {busyAction === "reset" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RotateCcw className="h-3.5 w-3.5" />
          )}
          <span>Judge Reset</span>
        </button>
      </div>

      {/* Fund Card in Sandbox */}
      <div className="mt-4 flex flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-zinc-700" />
          <span className="text-xs font-medium text-zinc-900">
            {isIssued ? "Top Up Card (Sandbox)" : "Fund & Issue Card (Sandbox)"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-zinc-500">
              $
            </span>
            <input
              type="number"
              min={isIssued ? 9 : 10}
              max={5000}
              step="1"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              aria-label="Funding amount in USD"
              className="min-h-[44px] w-28 rounded-lg border border-zinc-200 bg-white pl-7 pr-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-zinc-400 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleFundSandbox}
            disabled={busyAction !== null || isClosed}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
          >
            {busyAction === "fund" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            <span>{isIssued ? "Instant Top-Up" : "Issue & Load"}</span>
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 flex flex-wrap gap-2.5">
        {(card.status === "activation_pending" || card.status === "issuing") &&
        isIssued ? (
          <button
            type="button"
            onClick={handleActivate}
            disabled={busyAction !== null}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busyAction === "activate" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>Activate Card</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => handleSimulateTx(15, "Spotify", "approved")}
          disabled={busyAction !== null || !isIssued || isClosed}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
        >
          {busyAction === "tx-approved" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ShoppingBag className="h-3.5 w-3.5 text-emerald-600" />
          )}
          <span>Simulate $15.00 Spotify (Approve)</span>
        </button>

        <button
          type="button"
          onClick={() => handleSimulateTx(500, "Over-Limit Merchant", "declined")}
          disabled={busyAction !== null || !isIssued || isClosed}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
        >
          {busyAction === "tx-declined" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-red-600" />
          )}
          <span>Simulate $500.00 (Decline)</span>
        </button>

        {card.card_type === "standard" ? (
          <button
            type="button"
            onClick={handleWalletCode}
            disabled={busyAction !== null || !isIssued || isClosed}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            {busyAction === "wallet" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Smartphone className="h-3.5 w-3.5 text-zinc-700" />
            )}
            <span>Get Apple / Google Pay Code</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => handleControl(isFrozen ? "unfreeze" : "freeze")}
          disabled={busyAction !== null || !isIssued || isClosed}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
        >
          {isFrozen ? (
            <Unlock className="h-3.5 w-3.5 text-zinc-700" />
          ) : (
            <Lock className="h-3.5 w-3.5 text-zinc-700" />
          )}
          <span>{isFrozen ? "Unfreeze Card" : "Freeze Card"}</span>
        </button>

        <button
          type="button"
          onClick={() => handleControl("close")}
          disabled={busyAction !== null || !isIssued || isClosed}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          <span>Close Card</span>
        </button>
      </div>

      {walletInfo ? (
        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700">
          {walletInfo.status === "link" && walletInfo.wallet_link ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Short-lived Apple / Google Wallet link ready:</span>
              <a
                href={walletInfo.wallet_link}
                target="_blank"
                rel="noreferrer"
                className="font-mono font-medium text-zinc-950 underline"
              >
                Open Wallet Link
              </a>
            </div>
          ) : (
            <span>
              Manual wallet provisioning: reveal card details above and add
              directly in Apple Wallet or Google Wallet.
            </span>
          )}
        </div>
      ) : null}

      {message ? (
        <div
          className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      ) : null}
    </div>
  );
}
