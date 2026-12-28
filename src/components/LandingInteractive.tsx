"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck, Sparkles } from "lucide-react";

type PreviewChain = {
  id: "tron" | "base" | "arbitrum" | "polygon";
  label: string;
  token: "USDT" | "USDC";
};

const PREVIEW_CHAINS: PreviewChain[] = [
  { id: "tron", label: "Tron USDT", token: "USDT" },
  { id: "base", label: "Base USDC", token: "USDC" },
  { id: "arbitrum", label: "Arbitrum USDC", token: "USDC" },
  { id: "polygon", label: "Polygon USDC", token: "USDC" },
];

interface MetricsData {
  cardsIssued: number;
  fundingOrdersProcessed: number;
  verifiedWebhooksIngested: number;
}

interface QuotePreview {
  destinationAmountUsdc: number;
  bridgeFeeUsd: number;
  estimatedSeconds: number;
  routeLabel: string;
}

export function LandingMetricsPill() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);

  useEffect(() => {
    fetch("/api/metrics")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setMetrics(data as MetricsData);
      })
      .catch(() => null);
  }, []);

  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 font-mono text-[11px] tabular-nums text-zinc-600">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      <span>Solana USDC Settlement</span>
      <span className="text-zinc-300">•</span>
      <span>
        {metrics ? `${metrics.cardsIssued} cards issued` : "Live Sandbox"}
      </span>
      {metrics ? (
        <>
          <span className="text-zinc-300">•</span>
          <span>{metrics.verifiedWebhooksIngested} verified webhooks</span>
        </>
      ) : null}
    </div>
  );
}

export function LandingCtaButtons() {
  const router = useRouter();
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  async function handleDemoStart() {
    setDemoError(null);
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setDemoError(json?.error?.message ?? "Unable to start demo");
        return;
      }
      router.push(json.redirectTo ?? "/onboarding");
      router.refresh();
    } catch {
      setDemoError("Network error starting demo session");
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/auth"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#27272A]"
        >
          <span>Create My Pay Link</span>
          <ArrowRight className="h-4 w-4" />
        </Link>

        <button
          type="button"
          onClick={handleDemoStart}
          disabled={loadingDemo}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:opacity-50"
        >
          {loadingDemo ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-zinc-700" />
          )}
          <span>Instant Judge / Voter Demo</span>
        </button>
      </div>
      {demoError ? (
        <p className="mt-2 text-xs text-red-600">{demoError}</p>
      ) : null}
    </div>
  );
}

export function LandingQuoteWidget() {
  const [selected, setSelected] = useState<PreviewChain>(PREVIEW_CHAINS[1]);
  const [amountInput, setAmountInput] = useState("100");
  const [quote, setQuote] = useState<QuotePreview | null>(null);
  const [loading, setLoading] = useState(false);

  const amountNum = Number(amountInput);
  const validAmount =
    Number.isFinite(amountNum) && amountNum >= 5 && amountNum <= 5000;

  useEffect(() => {
    if (!validAmount) {
      setQuote(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/quotes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            sourceChain: selected.id,
            sourceToken: selected.token,
            amountUsd: amountNum,
          }),
        });
        if (!res.ok) {
          setQuote(null);
          return;
        }
        const json = await res.json();
        setQuote(json.quote as QuotePreview);
      } catch {
        // Ignore abort/network errors in preview
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selected, amountNum, validAmount]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-900">
          Live Cross-Chain Quote
        </span>
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600">
          → Solana USDC
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1.5">
        {PREVIEW_CHAINS.map((chain) => (
          <button
            key={chain.id}
            type="button"
            onClick={() => setSelected(chain)}
            className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              selected.id === chain.id
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
            }`}
          >
            {chain.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <label
          htmlFor="landing-quote-amount"
          className="text-xs font-medium text-zinc-600"
        >
          You send ({selected.label})
        </label>
        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-zinc-500">
            $
          </span>
          <input
            id="landing-quote-amount"
            type="number"
            min={5}
            max={5000}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white pl-7 pr-16 font-mono text-base font-medium tabular-nums text-zinc-950 focus:border-zinc-400 focus:outline-none"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-zinc-400">
            {selected.token}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs">
        <div className="flex items-center justify-between text-zinc-600">
          <span>Estimated Bridge Fee</span>
          <span className="font-mono tabular-nums text-zinc-900">
            {loading
              ? "…"
              : quote
                ? `$${quote.bridgeFeeUsd.toFixed(2)}`
                : "$0.00"}
          </span>
        </div>
        <div className="flex items-center justify-between text-zinc-600">
          <span>Estimated Arrival</span>
          <span className="font-mono tabular-nums text-zinc-900">
            {loading ? "…" : quote ? `~${quote.estimatedSeconds}s` : "~15s"}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-zinc-200 pt-2 font-medium text-zinc-950">
          <span>Lands on Solana Card</span>
          <span className="font-mono text-sm tabular-nums">
            {loading
              ? "Quoting…"
              : quote
                ? `$${quote.destinationAmountUsdc.toFixed(2)} USDC`
                : validAmount
                  ? `$${amountNum.toFixed(2)} USDC`
                  : "—"}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        <span>One persistent card • $0 repeat issuance fee</span>
      </div>
    </div>
  );
}
