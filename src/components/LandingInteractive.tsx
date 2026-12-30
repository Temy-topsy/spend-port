"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { calculatePaymentFees, CARD_FEES, formatUsd } from "@/lib/fees";
import { ChainIcon } from "@/components/ui/ChainIcon";

type PreviewChain = {
  id: "base" | "tron" | "arbitrum" | "polygon";
  label: string;
  token: "USDC" | "USDT";
};

const PREVIEW_CHAINS: PreviewChain[] = [
  { id: "base", label: "Base", token: "USDC" },
  { id: "tron", label: "Tron", token: "USDT" },
  { id: "arbitrum", label: "Arbitrum", token: "USDC" },
  { id: "polygon", label: "Polygon", token: "USDC" },
];

interface MetricsData {
  cardsIssued: number;
  fundingOrdersProcessed: number;
  verifiedWebhooksIngested: number;
}

interface QuotePreview {
  bridgeFeeUsd: number;
  estimatedSeconds: number;
}

export function LandingMetricsLine() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);

  useEffect(() => {
    fetch("/api/metrics")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setMetrics(data as MetricsData);
      })
      .catch(() => null);
  }, []);

  if (!metrics) {
    return (
      <p className="text-[15px] leading-[1.5] text-[#C3C6F5]">
        Running live in the Vibed sandbox.
      </p>
    );
  }

  return (
    <p className="text-[15px] leading-[1.5] tabular-nums text-[#C3C6F5]">
      {metrics.cardsIssued} {metrics.cardsIssued === 1 ? "card" : "cards"}{" "}
      issued and {metrics.verifiedWebhooksIngested}{" "}
      {metrics.verifiedWebhooksIngested === 1 ? "webhook" : "webhooks"} verified
      in the sandbox so far.
    </p>
  );
}

export function DemoActionButton({
  variant = "dark",
  label = "Try the demo, no sign-up",
}: {
  variant?: "dark" | "light";
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDemo() {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const json = await res.json();
      if (res.ok) {
        router.push(json.redirectTo ?? "/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleDemo()}
      disabled={loading}
      className={
        variant === "light"
          ? "sp-btn-secondary inline-flex min-h-[52px] items-center justify-center px-5 text-[16px] whitespace-nowrap"
          : "sp-btn-dark inline-flex min-h-[52px] items-center justify-center px-5 text-[16px] whitespace-nowrap"
      }
    >
      {loading ? "Opening demo…" : label}
    </button>
  );
}

export function LandingHeroCtas() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <Link
        href="/auth"
        className="sp-btn-primary inline-flex min-h-[52px] w-full items-center justify-center px-6 text-[16px] whitespace-nowrap no-underline sm:w-auto"
      >
        Create my pay link
      </Link>
      <DemoActionButton
        variant="dark"
        label="Try the demo, no sign-up"
      />
    </div>
  );
}

export function LandingQuoteWidget() {
  const [isFirstPayment, setIsFirstPayment] = useState(false);
  const [selected, setSelected] = useState<PreviewChain>(PREVIEW_CHAINS[0]);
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
        setQuote({
          bridgeFeeUsd: json.quote?.bridgeFeeUsd ?? 0,
          estimatedSeconds: json.quote?.estimatedSeconds ?? 15,
        });
      } catch {
        // Silent fallback on abort/error
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selected, amountNum, validAmount]);

  const fees = calculatePaymentFees({
    amountUsd: validAmount ? amountNum : 0,
    cardType: "online",
    isFirstPayment,
    bridgeFeeUsd: quote?.bridgeFeeUsd ?? 0,
  });

  return (
    <div
      className="rounded-[18px] border border-[#E3E4EA] p-6 text-[#0A0A0A] shadow-[0_24px_60px_rgba(6,6,14,0.42)]"
      style={{
        backgroundColor: "#FFFFFF",
        backgroundImage:
          "radial-gradient(circle at 92% 8%, rgba(75, 83, 255, 0.11) 0%, rgba(236, 237, 255, 0.45) 26%, transparent 56%), radial-gradient(circle at 8% 42%, rgba(236, 237, 255, 0.65) 0%, transparent 48%)",
      }}
    >
      <div className="flex flex-col gap-[18px]">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-[20px] font-semibold leading-[1.25] tracking-[-0.015em] text-[#0A0A0A]">
            See what lands on your card
          </h2>
          <span className="shrink-0 text-[13px] font-medium tabular-nums text-[#5B5D6B]">
            ~{quote?.estimatedSeconds ?? 15}s
          </span>
        </div>

        <div
          role="group"
          aria-label="Which payment"
          className="grid grid-cols-2 gap-1.5 rounded-[10px] bg-[#F1F1F5] p-1"
        >
          <button
            type="button"
            aria-pressed={!isFirstPayment}
            onClick={() => setIsFirstPayment(false)}
            className={`min-h-[44px] rounded-[8px] text-[15px] font-semibold transition-colors ${
              !isFirstPayment
                ? "bg-[#4B53FF] text-[#FFFFFF] shadow-[0_2px_8px_rgba(75,83,255,0.28)]"
                : "bg-transparent text-[#5B5D6B] hover:text-[#0A0A0A]"
            }`}
          >
            Later payments
          </button>
          <button
            type="button"
            aria-pressed={isFirstPayment}
            onClick={() => setIsFirstPayment(true)}
            className={`min-h-[44px] rounded-[8px] text-[15px] font-semibold transition-colors ${
              isFirstPayment
                ? "bg-[#4B53FF] text-[#FFFFFF] shadow-[0_2px_8px_rgba(75,83,255,0.28)]"
                : "bg-transparent text-[#5B5D6B] hover:text-[#0A0A0A]"
            }`}
          >
            First payment
          </button>
        </div>

        <div
          role="group"
          aria-label="Network"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {PREVIEW_CHAINS.map((chain) => {
            const active = selected.id === chain.id;
            return (
              <button
                key={chain.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(chain)}
                className={`flex min-h-[48px] items-center justify-between gap-1.5 rounded-[10px] border px-3.5 text-[15px] text-[#0A0A0A] transition-colors ${
                  active
                    ? "border-[#4B53FF] bg-[#ECEDFF] shadow-[inset_0_0_0_1px_#4B53FF]"
                    : "border-[#E3E4EA] bg-[#F9F9FC] hover:border-[#CFD0DA] hover:bg-[#F1F1F5]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <ChainIcon
                    id={chain.id}
                    size={22}
                    tokenOverlay={chain.token === "USDT" ? "usdt" : "usdc"}
                  />
                  <strong className="font-semibold">{chain.label}</strong>
                </span>
                <span
                  className={`text-[13px] font-medium ${
                    active ? "text-[#343BD6]" : "text-[#5B5D6B]"
                  }`}
                >
                  {chain.token}
                </span>
              </button>
            );
          })}
        </div>

        <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-[#3C3E4A]">
          Lands on your card
          <span className="flex h-[56px] items-center gap-2 rounded-[10px] border border-[#CFD0DA] bg-[#F7F8FF] px-4 focus-within:border-[#4B53FF] focus-within:bg-[#FFFFFF]">
            <span className="font-heading text-[22px] font-semibold text-[#4B53FF]">
              $
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={5}
              max={5000}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full min-w-0 flex-1 border-0 bg-transparent font-heading text-[22px] font-semibold tabular-nums text-[#0A0A0A] outline-none"
            />
            <span className="text-[14px] font-semibold text-[#5B5D6B]">
              {selected.token}
            </span>
          </span>
        </label>

        {/* Textured Midnight settlement panel using signature contour-map-pattern */}
        <div className="relative isolate overflow-hidden rounded-[12px] bg-[#14163F] p-4 text-[14px] text-[#C3C6F5]">
          <img
            src="/images/contour-map-pattern.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-screen"
          />
          <div className="relative flex flex-col gap-2.5">
            {isFirstPayment ? (
              <div className="flex items-baseline justify-between gap-4">
                <span>Card creation, once</span>
                <span className="tabular-nums font-medium text-[#FFFFFF]">
                  +{formatUsd(fees.cardIssueFeeUsd)}
                </span>
              </div>
            ) : (
              <div className="flex items-baseline justify-between gap-4">
                <span>Card creation</span>
                <span className="font-medium tabular-nums text-[#A9AEFF]">
                  $0.00 repeat fee
                </span>
              </div>
            )}

            <div className="flex items-baseline justify-between gap-4">
              <span>Card load fee ({CARD_FEES.online.loadRateLabel})</span>
              <span className="tabular-nums font-medium text-[#FFFFFF]">
                +{formatUsd(fees.loadFeeUsd)}
              </span>
            </div>

            <div className="mt-1 flex items-end justify-between gap-3 border-t border-white/15 pt-3">
              <div className="flex flex-col">
                <span className="text-[15px] font-semibold text-[#FFFFFF]">
                  Client sends
                </span>
                <span className="text-[12px] text-[#A9AEFF]">
                  {loading
                    ? "Checking live rate…"
                    : `Online Card rate via ${selected.label}`}
                </span>
              </div>
              <span className="font-heading text-[28px] font-semibold leading-none tracking-[-0.025em] tabular-nums text-[#FFFFFF]">
                {validAmount ? formatUsd(fees.totalPayUsd) : "—"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
