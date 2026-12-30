"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from "lucide-react";

type FundingMode = "sandbox_instant" | "testnet_cctp_v2";

type ChainOption = {
  id: "tron" | "base" | "arbitrum" | "polygon" | "solana";
  label: string;
  tokens: Array<"USDT" | "USDC" | "SOL" | "BONK">;
};

const SANDBOX_CHAINS: ChainOption[] = [
  { id: "base", label: "Base", tokens: ["USDC"] },
  { id: "tron", label: "Tron", tokens: ["USDT"] },
  { id: "arbitrum", label: "Arbitrum", tokens: ["USDC"] },
  { id: "polygon", label: "Polygon", tokens: ["USDC"] },
  { id: "solana", label: "Solana", tokens: ["USDC", "SOL", "BONK"] },
];

interface QuoteData {
  provider: string;
  destinationAmountUsdc: number;
  bridgeFeeUsd: number;
  estimatedSeconds: number;
  routeLabel: string;
  rawQuote?: Record<string, unknown>;
}

interface CrossChainPaySheetProps {
  recipientUsername: string;
  cardType: "online" | "standard";
  hasActiveCard: boolean;
  cardId?: string;
  onSuccess?: () => void;
  onDone?: () => void;
}

export function CrossChainPaySheet({
  recipientUsername,
  cardType,
  hasActiveCard,
  cardId,
  onSuccess,
  onDone,
}: CrossChainPaySheetProps) {
  const minAmount = hasActiveCard ? 9 : 10;

  const [mode, setMode] = useState<FundingMode>("sandbox_instant");
  const [sourceChain, setSourceChain] = useState<ChainOption["id"]>("base");
  const [sourceToken, setSourceToken] = useState<"USDT" | "USDC" | "SOL" | "BONK">("USDC");
  const [amountInput, setAmountInput] = useState(hasActiveCard ? "25" : "25");

  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [stepLabel, setStepLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completedInfo, setCompletedInfo] = useState<{
    amountUsd: number;
    mode: FundingMode;
    explorerBaseSepoliaUrl?: string;
    explorerSolanaDevnetUrl?: string;
  } | null>(null);

  const parsedAmount = Number(amountInput);
  const isAmountValid =
    Number.isFinite(parsedAmount) &&
    parsedAmount >= minAmount &&
    parsedAmount <= 5000;

  // Keep token valid when chain changes
  function handleChainChange(nextChain: ChainOption["id"]) {
    setSourceChain(nextChain);
    const opt = SANDBOX_CHAINS.find((c) => c.id === nextChain);
    if (opt && !opt.tokens.includes(sourceToken)) {
      setSourceToken(opt.tokens[0]);
    }
  }

  // Fetch live quote from /api/quotes
  useEffect(() => {
    if (!isAmountValid) {
      setQuote(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingQuote(true);
      setQuoteError(null);
      try {
        const res = await fetch("/api/quotes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            sourceChain:
              mode === "testnet_cctp_v2" ? "base_sepolia" : sourceChain,
            sourceToken: mode === "testnet_cctp_v2" ? "USDC" : sourceToken,
            amountUsd: parsedAmount,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setQuote(null);
          setQuoteError(json?.error?.message ?? "Quote unavailable for pair");
          return;
        }
        setQuote(json.quote as QuoteData);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setQuoteError("Unable to fetch live quote");
        }
      } finally {
        setLoadingQuote(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mode, sourceChain, sourceToken, parsedAmount, isAmountValid]);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!isAmountValid) {
      setError(`Amount must be between $${minAmount}.00 and $5,000.00.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    setCompletedInfo(null);

    try {
      setStepLabel("1/3 Initiating Vibed Solana payment target…");
      const initRes = await fetch("/api/pay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(cardId ? { cardId } : { recipientUsername }),
          amountUsd: parsedAmount,
          sourceChain:
            mode === "testnet_cctp_v2" ? "base_sepolia" : sourceChain,
          sourceToken: mode === "testnet_cctp_v2" ? "USDC" : sourceToken,
          mode,
          ...(quote?.rawQuote ? { quotePayload: quote.rawQuote } : {}),
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) {
        setError(initJson?.error?.message ?? "Failed to initiate payment");
        return;
      }

      const orderId: string = initJson.order.id;
      const solanaAddress: string = initJson.payment.pay_address;

      let sourceTxHash: string | undefined;
      let solanaTxHash: string | undefined;
      let explorerBaseSepoliaUrl: string | undefined;
      let explorerSolanaDevnetUrl: string | undefined;

      if (mode === "testnet_cctp_v2") {
        setStepLabel("2/3 Loading Circle CCTP V2 bridge…");
        const { bridgeBaseSepoliaToSolanaDevnet } = await import(
          "@/lib/bridge-cctp"
        );
        const bridgeRes = await bridgeBaseSepoliaToSolanaDevnet({
          amountUsdc: parsedAmount.toFixed(2),
          solanaRecipientAddress: solanaAddress,
          onStatus: (msg) => setStepLabel(`2/3 ${msg}`),
        });
        sourceTxHash = bridgeRes.sourceTxHash;
        solanaTxHash = bridgeRes.solanaTxHash;
        explorerBaseSepoliaUrl = bridgeRes.explorerBaseSepoliaUrl;
        explorerSolanaDevnetUrl = bridgeRes.explorerSolanaDevnetUrl;
      } else {
        setStepLabel("2/3 Simulating cross-chain settlement to Solana…");
      }

      setStepLabel("3/3 Settling Vibed sandbox payment & loading card…");
      const compRes = await fetch("/api/pay/complete-sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          ...(sourceTxHash ? { sourceTxHash } : {}),
          ...(solanaTxHash ? { solanaTxHash } : {}),
        }),
      });
      const compJson = await compRes.json();
      if (!compRes.ok) {
        setError(compJson?.error?.message ?? "Failed to settle payment");
        return;
      }

      setCompletedInfo({
        amountUsd: parsedAmount,
        mode,
        explorerBaseSepoliaUrl,
        explorerSolanaDevnetUrl,
      });
      setStepLabel(null);
      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Payment flow interrupted"
      );
    } finally {
      setSubmitting(false);
    }
  }

  const activeChainObj =
    SANDBOX_CHAINS.find((c) => c.id === sourceChain) ?? SANDBOX_CHAINS[0];

  // Immediate confirmation screen to prevent duplicate payments
  if (completedInfo) {
    return (
      <div className="space-y-5 py-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
        </div>

        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-emerald-700">
            Payment Settled
          </div>
          <div className="mt-1 text-3xl font-semibold tracking-[-0.03em] tabular-nums text-zinc-950">
            ${completedInfo.amountUsd.toFixed(2)}
          </div>
          <p className="mt-1.5 text-sm text-zinc-600">
            Successfully loaded onto{" "}
            <span className="font-mono font-medium text-zinc-900">
              @{recipientUsername}
            </span>
            &apos;s {cardType === "standard" ? "Tap-to-Pay" : "Online"} card.
          </p>
        </div>

        {completedInfo.explorerBaseSepoliaUrl ? (
          <div className="flex flex-wrap justify-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs">
            <a
              href={completedInfo.explorerBaseSepoliaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-zinc-800 underline hover:text-zinc-950"
            >
              BaseScan (Sepolia) <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {completedInfo.explorerSolanaDevnetUrl ? (
              <a
                href={completedInfo.explorerSolanaDevnetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-zinc-800 underline hover:text-zinc-950"
              >
                Solana Explorer (Devnet) <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setCompletedInfo(null)}
            className="min-h-[44px] flex-1 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
          >
            Send Another Payment
          </button>
          {onDone ? (
            <button
              type="button"
              onClick={onDone}
              className="min-h-[44px] flex-1 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#27272A]"
            >
              Done
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handlePay} className="space-y-5">
      {/* Mode Segmented Control */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1">
        <button
          type="button"
          onClick={() => {
            setMode("sandbox_instant");
            setError(null);
          }}
          className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "sandbox_instant"
              ? "bg-white text-zinc-950 shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Instant Sandbox Deposit
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("testnet_cctp_v2");
            setError(null);
          }}
          className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "testnet_cctp_v2"
              ? "bg-white text-zinc-950 shadow-xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          Real On-Chain Testnet (CCTP V2)
        </button>
      </div>

      {mode === "sandbox_instant" ? (
        <div className="space-y-3">
          <div>
            <span className="block text-xs font-medium text-zinc-700">
              Source Chain
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SANDBOX_CHAINS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleChainChange(c.id)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    sourceChain === c.id
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-700">
              Asset
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {activeChainObj.tokens.map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => setSourceToken(tok)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    sourceToken === tok
                      ? "border-zinc-900 bg-zinc-100 text-zinc-950"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  {tok}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600">
          <div className="flex items-center justify-between font-medium text-zinc-900">
            <span>Base Sepolia USDC → Solana Devnet USDC</span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] text-emerald-700">
              CCTP V2 FAST
            </span>
          </div>
          <p className="mt-1 leading-relaxed">
            Bridges real Base Sepolia USDC → Solana Devnet USDC via Circle&apos;s
            forwarder (no SOL gas needed). Your MetaMask needs a little{" "}
            <span className="font-medium text-zinc-800">Base Sepolia ETH</span>{" "}
            for gas and{" "}
            <a
              href="https://faucet.circle.com"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-zinc-900 underline"
            >
              Base Sepolia USDC
            </a>
            .
          </p>
        </div>
      )}

      {/* Amount Input */}
      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="pay-amount-usd"
            className="text-xs font-medium text-zinc-700"
          >
            Amount to load onto @{recipientUsername}&apos;s{" "}
            {cardType === "standard" ? "Tap-to-Pay" : "Online"} card
          </label>
          <span className="font-mono text-[11px] tabular-nums text-zinc-500">
            Min ${minAmount}.00
          </span>
        </div>
        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-zinc-500">
            $
          </span>
          <input
            id="pay-amount-usd"
            type="number"
            min={minAmount}
            max={5000}
            step="0.01"
            required
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white pl-7 pr-16 font-mono text-base font-medium tabular-nums text-zinc-950 focus:border-zinc-400 focus:outline-none"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-zinc-400">
            USD
          </span>
        </div>
      </div>

      {/* Live Quote & Fee Breakdown */}
      <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-xs">
        <div className="flex items-start justify-between gap-4 text-zinc-600">
          <span className="shrink-0">Route</span>
          <span className="text-right font-mono text-zinc-900">
            {loadingQuote
              ? "Fetching quote…"
              : quote?.routeLabel ?? (quoteError ? "Fallback" : "—")}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-zinc-600">
          <span>Card Receives</span>
          <span className="font-mono tabular-nums text-zinc-900">
            {isAmountValid ? `$${parsedAmount.toFixed(2)} USD` : "—"}
          </span>
        </div>
        {!hasActiveCard ? (
          <div className="flex items-center justify-between gap-4 text-zinc-600">
            <span>One-Time Card Issuance</span>
            <span className="font-mono tabular-nums text-zinc-900">
              {cardType === "standard" ? "$20.10" : "$10.05"}
            </span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-4 text-zinc-600">
          <span>
            Vibed Load Fee ({cardType === "standard" ? "3.0%" : "3.8% + $0.10"})
          </span>
          <span className="font-mono tabular-nums text-zinc-900">
            {isAmountValid
              ? `$${(cardType === "standard"
                  ? parsedAmount * 0.03
                  : parsedAmount * 0.038 + 0.1
                ).toFixed(2)}`
              : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-zinc-600">
          <span>Est. Bridge Fee</span>
          <span className="font-mono tabular-nums text-zinc-900">
            {quote ? `$${quote.bridgeFeeUsd.toFixed(2)}` : "$0.00"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-zinc-600">
          <span>Est. Arrival</span>
          <span className="font-mono tabular-nums text-zinc-900">
            {quote ? `~${quote.estimatedSeconds}s` : "~15s"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-zinc-200 pt-2.5 font-medium text-zinc-950">
          <span>Solana USDC Settlement</span>
          <span className="font-mono tabular-nums">
            {quote
              ? `$${quote.destinationAmountUsdc.toFixed(2)} USDC`
              : isAmountValid
                ? `$${parsedAmount.toFixed(2)} USDC`
                : "—"}
          </span>
        </div>
        {quoteError ? (
          <p className="pt-1 font-mono text-[11px] text-amber-700">
            Live quote notice: {quoteError}
          </p>
        ) : null}
      </div>

      {stepLabel ? (
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 font-mono text-xs text-zinc-700">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-900" />
          <span>{stepLabel}</span>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting || !isAmountValid}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ArrowRight className="h-4 w-4" />
        )}
        <span>
          {mode === "testnet_cctp_v2"
            ? "Bridge & Pay with MetaMask (Base Sepolia)"
            : `Send $${isAmountValid ? parsedAmount.toFixed(2) : "0.00"} (Instant Sandbox)`}
        </span>
      </button>

      <div className="flex items-center justify-center gap-1.5 font-mono text-[11px] text-zinc-400">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        <span>
          {hasActiveCard
            ? "Reloads existing card ($0 repeat issuance fee)"
            : "First load issues & funds persistent Solana card"}
        </span>
      </div>
    </form>
  );
}
