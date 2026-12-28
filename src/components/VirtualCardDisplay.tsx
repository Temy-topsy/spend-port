"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, ExternalLink, Loader2 } from "lucide-react";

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
  onCardSynced?: () => void;
}

function getStatusPill(status: string) {
  switch (status) {
    case "active":
      return {
        label: "active",
        classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        dot: "bg-emerald-400",
      };
    case "activation_pending":
    case "issuing":
      return {
        label: status,
        classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        dot: "bg-amber-400",
      };
    case "frozen":
    case "closed":
    case "failed":
      return {
        label: status,
        classes: "bg-red-500/15 text-red-300 border-red-500/30",
        dot: "bg-red-400",
      };
    default:
      return {
        label: "unfunded",
        classes: "bg-zinc-700/60 text-zinc-300 border-zinc-600",
        dot: "bg-zinc-400",
      };
  }
}

export function VirtualCardDisplay({
  card,
  onCardSynced,
}: VirtualCardDisplayProps) {
  const [secrets, setSecrets] = useState<RevealedSecrets | null>(null);
  const [loadingReveal, setLoadingReveal] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Auto-mask revealed PAN/CVV after 30 seconds or on unmount (Section 10.2)
  useEffect(() => {
    if (!secrets) return;
    const timer = setTimeout(() => {
      setSecrets(null);
    }, 30_000);
    return () => clearTimeout(timer);
  }, [secrets]);

  useEffect(() => {
    return () => setSecrets(null);
  }, []);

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
        setRevealError(json?.error?.message ?? "Unable to reveal card details");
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
      setRevealError("Network error while revealing card details");
    } finally {
      setLoadingReveal(false);
    }
  }

  async function handleCopy(field: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  }

  const pill = getStatusPill(card.status);
  const formattedPan = secrets?.number
    ? secrets.number.replace(/(\d{4})(?=\d)/g, "$1 ")
    : `•••• •••• •••• ${card.last4 ?? "••••"}`;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        {/* 1.586:1 Matte Charcoal Virtual Mastercard */}
        <div
          className="relative flex w-full max-w-[340px] flex-col justify-between rounded-xl border border-zinc-700/80 bg-[#121316] p-5 text-white"
          style={{ aspectRatio: "1.586 / 1" }}
        >
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
              {card.card_type === "standard" ? "Tap-to-Pay" : "Online"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${pill.classes}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} />
              {pill.label}
            </span>
          </div>

          <div className="my-2">
            <div className="font-mono text-base tracking-wider tabular-nums text-zinc-100 sm:text-lg">
              {formattedPan}
            </div>
            {secrets ? (
              <div className="mt-2 flex items-center gap-4 font-mono text-xs tabular-nums text-zinc-300">
                <span>EXP {secrets.expiry ?? "--/--"}</span>
                <span>CVV {secrets.cvv ?? "---"}</span>
              </div>
            ) : null}
          </div>

          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                Cardholder
              </div>
              <div className="max-w-[180px] truncate text-xs font-medium text-zinc-100">
                {card.label}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono text-xs font-semibold tracking-tight text-zinc-200">
                MASTERCARD
              </span>
            </div>
          </div>
        </div>

        {/* Balance & Reveal Controls */}
        <div className="flex flex-1 flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Available Balance
            </div>
            <div className="mt-1 text-4xl font-semibold tracking-[-0.03em] tabular-nums text-zinc-950">
              ${Number(card.balance_usd ?? 0).toFixed(2)}
            </div>
            <p className="mt-1 font-mono text-xs text-zinc-500">
              {card.vibed_card_id
                ? `ID: ${card.vibed_card_id}`
                : "Not yet issued — fund with $10+ to issue"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleReveal}
              disabled={loadingReveal || !card.vibed_card_id}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingReveal ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : secrets ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
              <span>{secrets ? "Hide Details" : "Reveal Details"}</span>
            </button>

            {secrets?.number ? (
              <button
                type="button"
                onClick={() => handleCopy("pan", secrets.number!)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {copiedField === "pan" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy Number</span>
              </button>
            ) : null}

            {secrets?.cvv ? (
              <button
                type="button"
                onClick={() => handleCopy("cvv", secrets.cvv!)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {copiedField === "cvv" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy CVV</span>
              </button>
            ) : null}
          </div>

          {secrets?.billing_address ? (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-xs text-zinc-600">
              <span className="font-medium text-zinc-900">Billing Address: </span>
              <span className="font-mono">{secrets.billing_address}</span>
            </div>
          ) : null}

          {secrets?.details_url ? (
            <a
              href={secrets.details_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-900 underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open single-use secure card details page
            </a>
          ) : null}

          {secrets ? (
            <p className="font-mono text-[11px] text-zinc-400">
              Auto-masks in 30s. Never persisted to database or storage.
            </p>
          ) : null}

          {revealError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {revealError}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
