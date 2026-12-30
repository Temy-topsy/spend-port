"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/Primitives";

export interface CardRecord {
  id: string;
  vibed_card_id: string | null;
  card_type: "online" | "standard";
  label: string;
  status: string;
  last4: string | null;
  balance_usd: number;
}

interface RevealedSecrets {
  number?: string;
  cvv?: string;
  expiry?: string;
  billing_address?: string;
  details_url?: string;
}

interface VirtualCardDisplayProps {
  card: CardRecord;
  username: string;
  onCardSynced?: () => void;
  onActivate?: () => Promise<void> | void;
  onFreezeToggle?: () => Promise<void> | void;
  onOpenOptions?: () => void;
  busyControl?: boolean;
}

function getCardVisualConfig(status: string) {
  switch (status) {
    case "unfunded":
      return {
        bg: "bg-[#26284F]",
        text: "text-[#F9F9F9]",
        subText: "text-[#C3C6F5]",
        logoVariant: "white-on-blue" as const,
        patternOpacity: 0.22,
        statusText: "Not funded yet",
        icon: "clock" as const,
      };
    case "issuing":
      return {
        bg: "bg-[#26284F]",
        text: "text-[#F9F9F9]",
        subText: "text-[#C3C6F5]",
        logoVariant: "white-on-blue" as const,
        patternOpacity: 0.22,
        statusText: "Creating card",
        icon: "clock" as const,
      };
    case "activation_pending":
      return {
        bg: "bg-[#14163F]",
        text: "text-[#F9F9F9]",
        subText: "text-[#C3C6F5]",
        logoVariant: "white-on-blue" as const,
        patternOpacity: 0.42,
        statusText: "Ready to activate",
        icon: "clock" as const,
      };
    case "frozen":
      return {
        bg: "bg-[#DDE0FF]",
        text: "text-[#14163F]",
        subText: "text-[#3D4070]",
        logoVariant: "on-light" as const,
        patternOpacity: 0,
        statusText: "Frozen",
        icon: "snow" as const,
      };
    case "closed":
    case "failed":
      return {
        bg: "bg-[#E3E4EA]",
        text: "text-[#4A4B57]",
        subText: "text-[#4A4B57]",
        logoVariant: "on-light" as const,
        patternOpacity: 0,
        statusText: status === "failed" ? "Failed" : "Closed",
        icon: "x" as const,
      };
    case "active":
    default:
      return {
        bg: "bg-[#14163F]",
        text: "text-[#F9F9F9]",
        subText: "text-[#C3C6F5]",
        logoVariant: "white-on-blue" as const,
        patternOpacity: 0.42,
        statusText: "Active",
        icon: "check" as const,
      };
  }
}

export function VirtualCardDisplay({
  card,
  username,
  onCardSynced,
  onActivate,
  onFreezeToggle,
  onOpenOptions,
  busyControl = false,
}: VirtualCardDisplayProps) {
  const [secrets, setSecrets] = useState<RevealedSecrets | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [loadingReveal, setLoadingReveal] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Live 30-second countdown & hide immediately when tab loses focus
  useEffect(() => {
    if (!secrets) return;
    setSecondsLeft(30);

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSecrets(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const handleVisibility = () => {
      if (document.hidden) setSecrets(null);
    };
    const handleBlur = () => setSecrets(null);

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [secrets]);

  async function handleToggleReveal() {
    if (secrets) {
      setSecrets(null);
      return;
    }
    setRevealError(null);
    setLoadingReveal(true);
    try {
      const res = await fetch(`/api/cards/${card.id}?reveal=true`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setRevealError(
          json?.error?.message ?? "Card details aren't available yet."
        );
        return;
      }
      const vibed = json?.vibed;
      setSecrets({
        number: vibed?.number,
        cvv: vibed?.cvv,
        expiry: vibed?.expiry,
        billing_address: vibed?.billing_address,
        details_url: vibed?.details_url,
      });
      onCardSynced?.();
    } catch {
      setRevealError("Could not reach the server. Try again.");
    } finally {
      setLoadingReveal(false);
    }
  }

  async function handleCopy(field: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  const visual = getCardVisualConfig(card.status);
  const formattedPan = secrets?.number
    ? secrets.number.replace(/(\d{4})(?=\d)/g, "$1 ")
    : card.last4
      ? `•••• ${card.last4}`
      : "•••• ••••";

  const isIssued = Boolean(card.vibed_card_id);
  const isFrozen = card.status === "frozen";
  const isClosed = card.status === "closed" || card.status === "failed";
  const isActivationPending = card.status === "activation_pending";

  return (
    <section aria-label="Your card" className="flex flex-col gap-3.5">
      {/* 1.586:1 Virtual Card */}
      <div
        className={`relative isolate w-full overflow-hidden rounded-[16px] ${visual.bg} ${visual.text}`}
        style={{ aspectRatio: "1.586 / 1" }}
      >
        {visual.patternOpacity > 0 ? (
          <img
            src="/images/card-line-pattern.jpg"
            alt=""
            style={{ opacity: visual.patternOpacity }}
            className="absolute inset-0 h-full w-full object-cover mix-blend-screen"
          />
        ) : null}

        <div className="absolute inset-0 flex flex-col justify-between p-[7%_7.5%]">
          <div className="flex items-start justify-between gap-3">
            <BrandLogo variant={visual.logoVariant} height={24} />
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] font-semibold">
              {visual.icon === "check" ? (
                <svg
                  width="16"
                  height="16"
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
              ) : visual.icon === "clock" ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="7" />
                  <path d="M10 6v4l2.6 1.8" />
                </svg>
              ) : visual.icon === "snow" ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 2.5v15M3.5 6.2l13 7.6M16.5 6.2l-13 7.6M8 4l2 1.8L12 4M8 16l2-1.8 2 1.8" />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
                </svg>
              )}
              <span>{visual.statusText}</span>
            </span>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className={`text-[14px] leading-[1.3] ${visual.subText}`}>
                {card.card_type === "standard"
                  ? "Tap-to-Pay Card"
                  : "Online Card"}
              </span>
              <span className="font-heading text-[19px] font-semibold leading-[1.2] tracking-[0.02em] tabular-nums whitespace-nowrap">
                {formattedPan}
              </span>
              <span className="text-[15px] leading-[1.3]">@{username}</span>
            </div>
            <span className="font-heading text-[15px] font-semibold tracking-[-0.01em]">
              Mastercard
            </span>
          </div>
        </div>
      </div>

      {/* Revealed Details Strip (Expiry, CVC, 30s countdown) */}
      {secrets ? (
        <div
          role="status"
          className="flex flex-col gap-2.5 rounded-[10px] bg-[#ECEDFF] px-4 py-3.5 text-[15px] text-[#0A0A0A]"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5">
            <span>
              <span className="text-[#5B5D6B]">Expires </span>
              <strong className="font-semibold tabular-nums">
                {secrets.expiry ?? "--/--"}
              </strong>
            </span>
            <span>
              <span className="text-[#5B5D6B]">CVC </span>
              <strong className="font-semibold tabular-nums">
                {secrets.cvv ?? "---"}
              </strong>
            </span>
            <span className="tabular-nums text-[#5B5D6B]">
              Hides in {secondsLeft}s
            </span>
          </div>

          {secrets.number || secrets.cvv ? (
            <div className="flex flex-wrap gap-2">
              {secrets.number ? (
                <button
                  type="button"
                  onClick={() => handleCopy("pan", secrets.number!)}
                  className="sp-btn-secondary min-h-[36px] px-3 text-[14px]"
                >
                  {copiedField === "pan" ? "Copied number" : "Copy number"}
                </button>
              ) : null}
              {secrets.cvv ? (
                <button
                  type="button"
                  onClick={() => handleCopy("cvv", secrets.cvv!)}
                  className="sp-btn-secondary min-h-[36px] px-3 text-[14px]"
                >
                  {copiedField === "cvv" ? "Copied CVC" : "Copy CVC"}
                </button>
              ) : null}
            </div>
          ) : null}

          {secrets.billing_address ? (
            <div className="text-[14px] text-[#5B5D6B]">
              Billing address:{" "}
              <span className="text-[#0A0A0A]">{secrets.billing_address}</span>
            </div>
          ) : null}

          {secrets.details_url ? (
            <a
              href={secrets.details_url}
              target="_blank"
              rel="noreferrer"
              className="text-[15px] font-semibold text-[#343BD6] underline"
            >
              Open single-use secure card details
            </a>
          ) : null}
        </div>
      ) : null}

      {revealError ? (
        <div
          role="alert"
          className="rounded-[10px] bg-[#FDECEE] px-4 py-3 text-[15px] text-[#B4232F]"
        >
          {revealError}
        </div>
      ) : null}

      {/* Card Action Controls per State */}
      {isClosed ? (
        <Link
          href="/onboarding"
          className="sp-btn-primary flex min-h-[48px] w-full items-center justify-center px-5 text-[16px] no-underline"
        >
          Create a new card
        </Link>
      ) : isActivationPending && onActivate ? (
        <button
          type="button"
          onClick={onActivate}
          disabled={busyControl}
          className="sp-btn-primary flex min-h-[48px] w-full items-center justify-center px-5 text-[16px]"
        >
          {busyControl ? "Activating…" : "Activate card"}
        </button>
      ) : isFrozen && onFreezeToggle ? (
        <div className="grid grid-cols-[minmax(0,1fr)_46px] gap-2">
          <button
            type="button"
            onClick={onFreezeToggle}
            disabled={busyControl}
            className="sp-btn-primary flex min-h-[46px] items-center justify-center px-4 text-[15px]"
          >
            {busyControl ? "Unfreezing…" : "Unfreeze card"}
          </button>
          <button
            type="button"
            onClick={onOpenOptions}
            aria-label="More card options"
            className="sp-btn-secondary flex min-h-[46px] items-center justify-center p-0"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M5 10h.01M10 10h.01M15 10h.01" />
            </svg>
          </button>
        </div>
      ) : isIssued ? (
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_46px] gap-2">
          <button
            type="button"
            onClick={handleToggleReveal}
            disabled={loadingReveal}
            className="sp-btn-secondary flex min-h-[46px] items-center justify-center gap-2 px-3.5 text-[15px] whitespace-nowrap"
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
              className="shrink-0"
            >
              <path d="M2.5 10S5.2 4.8 10 4.8 17.5 10 17.5 10 14.8 15.2 10 15.2 2.5 10 2.5 10z" />
              <circle cx="10" cy="10" r="2.3" />
            </svg>
            <span>
              {loadingReveal
                ? "Loading…"
                : secrets
                  ? "Hide details"
                  : "Show details"}
            </span>
          </button>

          <button
            type="button"
            onClick={onFreezeToggle}
            disabled={busyControl}
            className="sp-btn-secondary flex min-h-[46px] items-center justify-center gap-2 px-3.5 text-[15px] whitespace-nowrap"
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
              className="shrink-0"
            >
              <path d="M10 2.5v15M3.5 6.2l13 7.6M16.5 6.2l-13 7.6M8 4l2 1.8L12 4M8 16l2-1.8 2 1.8" />
            </svg>
            <span>{busyControl ? "Freezing…" : "Freeze"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenOptions}
            aria-label="More card options"
            className="sp-btn-secondary flex min-h-[46px] items-center justify-center p-0"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M5 10h.01M10 10h.01M15 10h.01" />
            </svg>
          </button>
        </div>
      ) : null}
    </section>
  );
}
