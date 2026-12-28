"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ExternalLink,
  Plus,
  Webhook,
} from "lucide-react";

interface JudgeWalkthroughBannerProps {
  username: string;
  hasCardIssued: boolean;
  isCardActive: boolean;
  hasTransactions: boolean;
  webhookCount: number;
  onOpenFundModal: () => void;
  onOpenWebhooks: () => void;
}

export function JudgeWalkthroughBanner({
  username,
  hasCardIssued,
  isCardActive,
  hasTransactions,
  webhookCount,
  onOpenFundModal,
  onOpenWebhooks,
}: JudgeWalkthroughBannerProps) {
  const [collapsed, setCollapsed] = useState(false);

  const step1Done = Boolean(username);
  const step2Done = hasCardIssued;
  const step3Done = isCardActive && (hasTransactions || webhookCount > 0);
  const completedCount = [step1Done, step2Done, step3Done].filter(
    Boolean
  ).length;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-700">
            {completedCount}/3
          </span>
          <span className="text-xs font-medium text-zinc-900 sm:text-sm">
            Judge Walkthrough (60-Second Loop)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Expand walkthrough" : "Collapse walkthrough"}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
        >
          <span>{collapsed ? "Show" : "Hide"}</span>
          {collapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {!collapsed ? (
        <div className="grid grid-cols-1 gap-3 border-t border-zinc-100 p-4 sm:grid-cols-3 sm:px-5">
          <div className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="flex items-start gap-2">
              {step1Done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              )}
              <div className="text-xs">
                <div className="font-medium text-zinc-900">
                  1. Open your /pay/{username} link
                </div>
                <p className="mt-0.5 text-zinc-500">
                  Shareable zero-login checkout page.
                </p>
              </div>
            </div>
            <Link
              href={`/pay/${username}`}
              target="_blank"
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <span>Open Checkout</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="flex items-start gap-2">
              {step2Done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              )}
              <div className="text-xs">
                <div className="font-medium text-zinc-900">
                  2. Run a cross-chain deposit
                </div>
                <p className="mt-0.5 text-zinc-500">
                  Instant Sandbox or Base Sepolia CCTP V2.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenFundModal}
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#27272A]"
            >
              <Plus className="h-3 w-3" />
              <span>Fund Card</span>
            </button>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="flex items-start gap-2">
              {step3Done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              )}
              <div className="text-xs">
                <div className="font-medium text-zinc-900">
                  3. Activate, spend &amp; inspect webhooks
                </div>
                <p className="mt-0.5 text-zinc-500">
                  Simulate purchases &amp; check HMAC signatures.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenWebhooks}
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <Webhook className="h-3 w-3 text-emerald-600" />
              <span>Inspect Webhooks ({webhookCount})</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
