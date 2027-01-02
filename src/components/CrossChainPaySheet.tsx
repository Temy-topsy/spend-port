"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  calculatePaymentFees,
  CARD_FEES,
  formatUsd,
  MAX_LOAD_USD,
} from "@/lib/fees";
import { ChainIcon } from "@/components/ui/ChainIcon";

type FundingMode = "sandbox_instant" | "testnet_cctp_v2";
type SourceChainId = "base" | "tron" | "arbitrum" | "polygon" | "solana";
type SourceTokenId = "USDC" | "USDT" | "SOL" | "BONK";

interface NetworkOption {
  id: SourceChainId;
  label: string;
  sublabel: string;
  defaultToken: SourceTokenId;
}

const NETWORK_OPTIONS: NetworkOption[] = [
  { id: "base", label: "Base", sublabel: "USDC", defaultToken: "USDC" },
  { id: "tron", label: "Tron", sublabel: "USDT", defaultToken: "USDT" },
  { id: "arbitrum", label: "Arbitrum", sublabel: "USDC", defaultToken: "USDC" },
  { id: "polygon", label: "Polygon", sublabel: "USDC", defaultToken: "USDC" },
  {
    id: "solana",
    label: "Solana",
    sublabel: "USDC, SOL or BONK",
    defaultToken: "USDC",
  },
];

const SOLANA_TOKENS: SourceTokenId[] = ["USDC", "SOL", "BONK"];
const PRESET_AMOUNTS = [25, 50, 100, 250];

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
  hideHeader?: boolean;
  onSuccess?: () => void;
  onDone?: () => void;
}

function chainDisplayName(chain: SourceChainId | "base_sepolia"): string {
  switch (chain) {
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
    case "base_sepolia":
      return "Base Sepolia";
  }
}

function shortenHash(hash: string): string {
  if (hash.length <= 12) return hash;
  return `${hash.slice(0, 5)}…${hash.slice(-4)}`;
}

export function CrossChainPaySheet({
  recipientUsername,
  cardType,
  hasActiveCard,
  cardId,
  hideHeader = false,
  onSuccess,
  onDone,
}: CrossChainPaySheetProps) {
  const isFirstPayment = !hasActiveCard;
  const minAmount = isFirstPayment ? 10 : 9;

  const [mode, setMode] = useState<FundingMode>("sandbox_instant");
  const [sourceChain, setSourceChain] = useState<SourceChainId>("base");
  const [sourceToken, setSourceToken] = useState<SourceTokenId>("USDC");
  const [amountInput, setAmountInput] = useState("25");
  const [quoteRetryNonce, setQuoteRetryNonce] = useState(0);

  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [rateUnavailable, setRateUnavailable] = useState(false);

  // Payment progress states: idle -> sending (steps 0..3) -> slow (>3 min) -> complete
  const [phase, setPhase] = useState<"form" | "sending" | "slow" | "complete">(
    "form"
  );
  const [activeStep, setActiveStep] = useState<number>(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [orderRef, setOrderRef] = useState<string>("");
  const [completedInfo, setCompletedInfo] = useState<{
    landsOnCardUsd: number;
    totalPayUsd: number;
    loadFeeUsd: number;
    cardIssueFeeUsd: number;
    bridgeFeeUsd: number;
    chainLabel: string;
    token: string;
    paidAt: string;
    txHash?: string;
    explorerBaseSepoliaUrl?: string;
    explorerSolanaDevnetUrl?: string;
  } | null>(null);

  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parsedAmount = Number(amountInput);
  const isTooSmall =
    amountInput.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    parsedAmount < minAmount;
  const isTooLarge =
    Number.isFinite(parsedAmount) && parsedAmount > MAX_LOAD_USD;
  const isAmountValid =
    Number.isFinite(parsedAmount) &&
    parsedAmount >= minAmount &&
    parsedAmount <= MAX_LOAD_USD;

  const activeChain =
    mode === "testnet_cctp_v2" ? "base_sepolia" : sourceChain;
  const activeToken: SourceTokenId =
    mode === "testnet_cctp_v2" ? "USDC" : sourceToken;

  const fees = calculatePaymentFees({
    amountUsd: isAmountValid ? parsedAmount : 0,
    cardType,
    isFirstPayment,
    bridgeFeeUsd: quote?.bridgeFeeUsd ?? 0,
  });

  const handleSelectNetwork = useCallback((net: NetworkOption) => {
    setSourceChain(net.id);
    setSourceToken(net.defaultToken);
    setRateUnavailable(false);
    setSubmitError(null);
  }, []);

  // Fetch live rate from /api/quotes (never leak raw API errors)
  useEffect(() => {
    if (!isAmountValid) {
      setQuote(null);
      setRateUnavailable(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingQuote(true);
      setRateUnavailable(false);
      try {
        const res = await fetch("/api/quotes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            sourceChain: activeChain,
            sourceToken: activeToken,
            amountUsd: parsedAmount,
          }),
        });
        if (!res.ok) {
          setQuote(null);
          setRateUnavailable(true);
          return;
        }
        const json = await res.json();
        setQuote(json.quote as QuoteData);
        setRateUnavailable(false);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setQuote(null);
          setRateUnavailable(true);
        }
      } finally {
        setLoadingQuote(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeChain, activeToken, parsedAmount, isAmountValid, quoteRetryNonce]);

  // Cleanup 3-minute slow-payment timer
  useEffect(() => {
    return () => {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
    };
  }, []);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!isAmountValid || rateUnavailable) return;

    setSubmitError(null);
    setPhase("sending");
    setActiveStep(0);
    setStartedAt(new Date());

    if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
    slowTimerRef.current = setTimeout(() => {
      setPhase((curr) => (curr === "sending" ? "slow" : curr));
    }, 180_000);

    try {
      const initRes = await fetch("/api/pay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(cardId ? { cardId } : { recipientUsername }),
          amountUsd: parsedAmount,
          sourceChain: activeChain,
          sourceToken: activeToken,
          mode,
          ...(quote?.rawQuote ? { quotePayload: quote.rawQuote } : {}),
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) {
        throw new Error(
          initJson?.error?.message ?? "Could not start this payment."
        );
      }

      const orderId: string = initJson.order.id;
      const solanaAddress: string = initJson.payment.pay_address;
      setOrderRef(`SP-${orderId.slice(0, 5).toUpperCase()}`);
      setActiveStep(1);

      let sourceTxHash: string | undefined;
      let solanaTxHash: string | undefined;
      let explorerBaseSepoliaUrl: string | undefined;
      let explorerSolanaDevnetUrl: string | undefined;

      if (mode === "testnet_cctp_v2") {
        const { bridgeBaseSepoliaToSolanaDevnet } = await import(
          "@/lib/bridge-cctp"
        );
        const bridgeRes = await bridgeBaseSepoliaToSolanaDevnet({
          amountUsdc: fees.totalPayUsd.toFixed(2),
          solanaRecipientAddress: solanaAddress,
        });
        sourceTxHash = bridgeRes.sourceTxHash;
        solanaTxHash = bridgeRes.solanaTxHash;
        explorerBaseSepoliaUrl = bridgeRes.explorerBaseSepoliaUrl;
        explorerSolanaDevnetUrl = bridgeRes.explorerSolanaDevnetUrl;
      }

      setActiveStep(2);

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
        throw new Error(
          compJson?.error?.message ?? "Could not settle this payment."
        );
      }

      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      setActiveStep(3);

      setCompletedInfo({
        landsOnCardUsd: fees.landsOnCardUsd,
        totalPayUsd: fees.totalPayUsd,
        loadFeeUsd: fees.loadFeeUsd,
        cardIssueFeeUsd: fees.cardIssueFeeUsd,
        bridgeFeeUsd: fees.bridgeFeeUsd,
        chainLabel: chainDisplayName(activeChain),
        token: activeToken,
        paidAt: new Date().toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        txHash: solanaTxHash ?? sourceTxHash,
        explorerBaseSepoliaUrl,
        explorerSolanaDevnetUrl,
      });
      setPhase("complete");
      onSuccess?.();
    } catch (err) {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      setPhase("form");
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Payment was interrupted. You haven't been charged."
      );
    }
  }

  // 1) Slow payment (> 3 min) view
  if (phase === "slow") {
    const startTime = startedAt
      ? startedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "Just now";
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-[30px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
            This one&apos;s taking longer
          </h1>
          <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
            Your {formatUsd(fees.totalPayUsd)} left{" "}
            {chainDisplayName(activeChain)} and is still on its way to Solana.
            It&apos;s safe, and you don&apos;t need to pay again.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 rounded-[14px] border border-[#E3E4EA] bg-[#FFFFFF] px-5 py-4 text-[16px]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">Payment received</span>
            <span className="tabular-nums text-[#0A0A0A]">{startTime}</span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">Moving to Solana</span>
            <span className="tabular-nums text-[#0A0A0A]">
              Over 3 minutes so far
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">Reference</span>
            <span className="font-mono text-[15px] text-[#0A0A0A]">
              {orderRef || "SP-PENDING"}
            </span>
          </div>
        </div>

        <a
          href="https://sepolia.basescan.org"
          target="_blank"
          rel="noreferrer"
          className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center gap-2 px-5 text-[16px]"
        >
          See it on the explorer
        </a>
      </div>
    );
  }

  // 2) Four-step sending tracker
  if (phase === "sending") {
    const steps = [
      {
        title: "Payment received",
        sub: `${formatUsd(fees.totalPayUsd)} in ${activeToken} on ${chainDisplayName(activeChain)}`,
      },
      {
        title: "Moved to Solana",
        sub: "Arrives there as USDC",
      },
      {
        title: "Payment settled",
        sub: "Confirmed by Vibed",
      },
      {
        title: `On @${recipientUsername}'s card`,
        sub: `${formatUsd(fees.landsOnCardUsd)} ready to spend`,
      },
    ];

    return (
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-[32px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
            Sending {formatUsd(fees.totalPayUsd)}
          </h1>
          <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
            Usually about {quote?.estimatedSeconds ?? 15} seconds. You can close
            this page, the payment carries on.
          </p>
        </div>

        <ol aria-live="polite" className="m-0 list-none p-0">
          {steps.map((step, idx) => {
            const isDone = idx < activeStep;
            const isCurrent = idx === activeStep;
            const isLast = idx === steps.length - 1;
            return (
              <li key={step.title} className="flex gap-4">
                <span className="flex flex-col items-center">
                  {isDone ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#4B53FF] text-[#FFFFFF]">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4.5 10.5l3.7 3.7 7.3-8" />
                      </svg>
                    </span>
                  ) : isCurrent ? (
                    <span className="h-7 w-7 rounded-full border-[8px] border-[#4B53FF] bg-[#FFFFFF]" />
                  ) : (
                    <span className="h-7 w-7 rounded-full border-2 border-[#C4C5D0] bg-transparent" />
                  )}
                  {!isLast ? (
                    <span
                      className={`min-h-[36px] w-[2px] flex-1 ${
                        isDone ? "bg-[#4B53FF]" : "bg-[#E3E4EA]"
                      }`}
                    />
                  ) : null}
                </span>
                <span className="flex flex-col pb-6 pt-0.5">
                  <strong
                    className={`text-[17px] font-semibold ${
                      isDone || isCurrent ? "text-[#0A0A0A]" : "text-[#5B5D6B]"
                    }`}
                  >
                    {step.title}
                  </strong>
                  <span className="text-[15px] text-[#5B5D6B]">{step.sub}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // 3) Receipt / Complete screen (replaces form to prevent duplicate clicks)
  if (phase === "complete" && completedInfo) {
    const explorerUrl =
      completedInfo.explorerSolanaDevnetUrl ??
      completedInfo.explorerBaseSepoliaUrl;
    const explorerLabel = completedInfo.explorerSolanaDevnetUrl
      ? "See it on Solana"
      : "See it on BaseScan";

    return (
      <div className="flex flex-col gap-6">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#4B53FF] text-[#FFFFFF]">
          <svg
            width="30"
            height="30"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4.5 10.5l3.7 3.7 7.3-8" />
          </svg>
        </span>

        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-[32px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
            @{recipientUsername} has your{" "}
            <span className="tabular-nums">
              {formatUsd(completedInfo.landsOnCardUsd)}
            </span>
          </h1>
          <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
            It&apos;s on their card and ready to spend.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 rounded-[14px] border border-[#E3E4EA] bg-[#FFFFFF] px-5 py-4 text-[16px]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">Total sent</span>
            <span className="tabular-nums text-[#0A0A0A]">
              {completedInfo.totalPayUsd.toFixed(2)} {completedInfo.token}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">From</span>
            <span className="text-[#0A0A0A]">{completedInfo.chainLabel}</span>
          </div>
          {completedInfo.cardIssueFeeUsd > 0 ? (
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[#5B5D6B]">One-time card fee</span>
              <span className="tabular-nums text-[#0A0A0A]">
                {formatUsd(completedInfo.cardIssueFeeUsd)}
              </span>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">Card load fee</span>
            <span className="tabular-nums text-[#0A0A0A]">
              {formatUsd(completedInfo.loadFeeUsd)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[#5B5D6B]">Paid</span>
            <span className="tabular-nums text-[#0A0A0A]">
              {completedInfo.paidAt}
            </span>
          </div>

          {explorerUrl && completedInfo.txHash ? (
            <div className="mt-1 flex items-center justify-between gap-3 border-t border-[#E3E4EA] pt-3">
              <span className="font-mono text-[15px] text-[#0A0A0A]">
                {shortenHash(completedInfo.txHash)}
              </span>
              <a
                href={explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-[#343BD6] no-underline hover:text-[#14163F]"
              >
                <span>{explorerLabel}</span>
                <svg
                  width="18"
                  height="18"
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
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3">
          {onDone ? (
            <button
              type="button"
              onClick={onDone}
              className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
            >
              Done
            </button>
          ) : (
            <Link
              href="/auth"
              className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px] no-underline"
            >
              Get a pay link like this
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setCompletedInfo(null);
              setPhase("form");
            }}
            className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
          >
            Send another payment
          </button>
        </div>
      </div>
    );
  }

  // 4) Main Pay Form
  const fallbackNetwork: NetworkOption =
    sourceChain === "base" ? NETWORK_OPTIONS[4] : NETWORK_OPTIONS[0];

  return (
    <form onSubmit={handlePay} className="flex flex-col gap-6">
      {!hideHeader ? (
        <div className="flex flex-col gap-1.5">
          <h1 className="font-heading text-[34px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#0A0A0A] lg:text-[48px] lg:leading-[1.06]">
            Pay @{recipientUsername}
          </h1>
          <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
            Goes straight onto their SpendPort card. No account needed.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-5">
        {/* Two-option mode switch */}
        <div className="flex flex-col gap-2">
          <div
            role="group"
            aria-label="How to pay"
            className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#EAEAF1] p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "sandbox_instant"}
              onClick={() => {
                setMode("sandbox_instant");
                setRateUnavailable(false);
                setSubmitError(null);
              }}
              className={`min-h-[44px] rounded-[7px] text-[15px] font-semibold ${
                mode === "sandbox_instant"
                  ? "bg-[#FFFFFF] text-[#0A0A0A] shadow-[0_1px_2px_rgba(10,10,20,0.14)]"
                  : "bg-transparent text-[#5B5D6B]"
              }`}
            >
              Demo payment
            </button>
            <button
              type="button"
              aria-pressed={mode === "testnet_cctp_v2"}
              onClick={() => {
                setMode("testnet_cctp_v2");
                setRateUnavailable(false);
                setSubmitError(null);
              }}
              className={`min-h-[44px] rounded-[7px] text-[15px] font-semibold ${
                mode === "testnet_cctp_v2"
                  ? "bg-[#FFFFFF] text-[#0A0A0A] shadow-[0_1px_2px_rgba(10,10,20,0.14)]"
                  : "bg-transparent text-[#5B5D6B]"
              }`}
            >
              Testnet wallet
            </button>
          </div>

          <p className="text-[15px] leading-[1.5] text-[#5B5D6B]">
            {mode === "sandbox_instant" ? (
              "Demo funds only — no real money is spent or received. No wallet needed."
            ) : (
              <>
                Uses free test USDC on Base Sepolia (no real money). Requires
                MetaMask and test ETH.{" "}
                <a
                  href="https://faucet.circle.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#343BD6] underline"
                >
                  Get test USDC
                </a>
              </>
            )}
          </p>
        </div>

        {/* Amount Input + Presets */}
        <div className="flex flex-col gap-2.5">
          <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
            Amount for @{recipientUsername}&apos;s card
            <span
              className={`flex items-baseline gap-1 rounded-[12px] border bg-[#FFFFFF] px-4 py-1.5 font-heading text-[36px] font-semibold leading-[1.2] tracking-[-0.03em] ${
                isTooSmall || isTooLarge
                  ? "border-[#B4232F]"
                  : "border-[#CFD0DA]"
              }`}
            >
              <span className="text-[#5B5D6B]">$</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                aria-label="Amount in USD"
                className="w-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[36px] tracking-[-0.03em] tabular-nums text-[#0A0A0A] outline-none"
              />
            </span>
          </label>

          {isTooSmall ? (
            <p role="alert" className="text-[15px] text-[#B4232F]">
              Minimum is {formatUsd(minAmount)}{" "}
              {isFirstPayment ? "for a first payment." : "for a top-up."}
            </p>
          ) : isTooLarge ? (
            <p role="alert" className="text-[15px] text-[#B4232F]">
              Maximum is {formatUsd(MAX_LOAD_USD)} per payment.
            </p>
          ) : null}

          <div className="grid grid-cols-4 gap-2">
            {PRESET_AMOUNTS.map((preset) => {
              const selected = parsedAmount === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAmountInput(String(preset))}
                  className={`min-h-[44px] rounded-[10px] border text-[15px] font-semibold tabular-nums ${
                    selected
                      ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#F9F9F9]"
                      : "border-[#CFD0DA] bg-[#FFFFFF] text-[#0A0A0A] hover:bg-[#F1F1F5]"
                  }`}
                >
                  ${preset}
                </button>
              );
            })}
          </div>
        </div>

        {/* Unified Pay From Picker (Demo mode) */}
        {mode === "sandbox_instant" ? (
          <div className="flex flex-col gap-2">
            <span
              id="pay-from-label"
              className="text-[15px] font-semibold text-[#0A0A0A]"
            >
              Pay from
            </span>
            <div
              role="group"
              aria-labelledby="pay-from-label"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {NETWORK_OPTIONS.map((net) => {
                const selected = sourceChain === net.id;
                return (
                  <button
                    key={net.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectNetwork(net)}
                    className={`flex min-h-[52px] items-center justify-between gap-2 rounded-[10px] border px-4 text-[15px] text-[#0A0A0A] ${
                      net.id === "solana" ? "sm:col-span-2" : ""
                    } ${
                      selected
                        ? "border-[#4B53FF] bg-[#ECEDFF] shadow-[inset_0_0_0_1px_#4B53FF]"
                        : "border-[#CFD0DA] bg-[#FFFFFF] hover:bg-[#F1F1F5]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <ChainIcon
                        id={net.id}
                        size={24}
                        tokenOverlay={
                          net.id === "tron"
                            ? "usdt"
                            : net.id === "solana"
                              ? undefined
                              : "usdc"
                        }
                      />
                      <strong className="font-semibold">{net.label}</strong>
                    </span>
                    <span className="text-[#5B5D6B]">{net.sublabel}</span>
                  </button>
                );
              })}
            </div>

            {sourceChain === "solana" ? (
              <div className="mt-1 grid grid-cols-3 gap-2">
                {SOLANA_TOKENS.map((tok) => {
                  const selected = sourceToken === tok;
                  return (
                    <button
                      key={tok}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setSourceToken(tok);
                        setRateUnavailable(false);
                      }}
                      className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border text-[15px] font-semibold ${
                        selected
                          ? "border-[#4B53FF] bg-[#ECEDFF] text-[#343BD6]"
                          : "border-[#CFD0DA] bg-[#FFFFFF] text-[#0A0A0A] hover:bg-[#F1F1F5]"
                      }`}
                    >
                      <ChainIcon
                        id={tok.toLowerCase() as "usdc" | "sol" | "bonk"}
                        size={20}
                      />
                      <span>{tok}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Graceful No-Rate State (hides fee/total & disables Pay) */}
        {rateUnavailable ? (
          <div
            role="alert"
            className="flex flex-col gap-3.5 rounded-[12px] bg-[#FFF3DC] px-[18px] py-4 text-[15px] text-[#8A4B00]"
          >
            <span className="flex gap-2.5">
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
                className="mt-0.5 shrink-0"
              >
                <path d="M10 3.5l7 12.5H3L10 3.5z" />
                <path d="M10 8.5v3.2M10 13.8v.2" />
              </svg>
              <span>
                <strong className="text-[16px] font-semibold">
                  No {chainDisplayName(activeChain)} rate right now
                </strong>
                <br />
                You haven&apos;t been charged. {fallbackNetwork.label} usually
                works straight away.
              </span>
            </span>
            <span className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSelectNetwork(fallbackNetwork)}
                className="sp-btn-secondary min-h-[44px] px-3.5 text-[15px]"
              >
                Pay from {fallbackNetwork.label}
              </button>
              <button
                type="button"
                onClick={() => setQuoteRetryNonce((n) => n + 1)}
                className="sp-btn-secondary min-h-[44px] px-3.5 text-[15px]"
              >
                Try {chainDisplayName(activeChain)} again
              </button>
            </span>
          </div>
        ) : isAmountValid ? (
          /* Unified Fee Breakdown */
          <div className="flex flex-col gap-2.5 border-t border-[#E3E4EA] pt-[18px] text-[16px]">
            {isFirstPayment ? (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[#5B5D6B]">One-time card fee</span>
                <span className="tabular-nums text-[#0A0A0A]">
                  +{formatUsd(fees.cardIssueFeeUsd)}
                </span>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[#5B5D6B]">
                Card load fee ({CARD_FEES[cardType].loadRateLabel})
              </span>
              <span className="tabular-nums text-[#0A0A0A]">
                +{formatUsd(fees.loadFeeUsd)}
              </span>
            </div>
            {fees.bridgeFeeUsd > 0 ? (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[#5B5D6B]">Bridge fee</span>
                <span className="tabular-nums text-[#0A0A0A]">
                  +{formatUsd(fees.bridgeFeeUsd)}
                </span>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-semibold text-[#0A0A0A]">
                @{recipientUsername} gets
              </span>
              <span className="font-heading text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-[#0A0A0A]">
                {formatUsd(fees.landsOnCardUsd)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[#5B5D6B]">Arrives</span>
              <span className="tabular-nums text-[#0A0A0A]">
                {loadingQuote
                  ? "Checking rate…"
                  : `In about ${quote?.estimatedSeconds ?? 15} seconds`}
              </span>
            </div>
          </div>
        ) : null}

        {submitError ? (
          <div
            role="alert"
            className="rounded-[10px] bg-[#FDECEE] px-4 py-3 text-[15px] text-[#B4232F]"
          >
            {submitError}
          </div>
        ) : null}

        {/* Sticky Bottom Pay Button on Mobile */}
        <div className="sticky bottom-0 -mx-5 bg-[#F9F9F9] px-5 py-3 sm:static sm:mx-0 sm:bg-transparent sm:p-0">
          <button
            type="submit"
            disabled={!isAmountValid || rateUnavailable || loadingQuote}
            className="sp-btn-primary flex min-h-[56px] w-full items-center justify-center px-5 text-[16px]"
          >
            {mode === "testnet_cctp_v2"
              ? `Connect MetaMask to send ${
                  isAmountValid ? formatUsd(fees.totalPayUsd) : "$0.00"
                } (Testnet)`
              : `Send ${
                  isAmountValid ? formatUsd(fees.totalPayUsd) : "$0.00"
                } (Demo funds)`}
          </button>
        </div>
      </div>
    </form>
  );
}
