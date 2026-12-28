"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { CardTierSelector } from "@/components/CardTierSelector";

export function OnboardingForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [cardType, setCardType] = useState<"online" | "standard">("online");
  const [phone, setPhone] = useState("");
  const [label, setLabel] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          cardType,
          phone: cardType === "standard" ? phone.trim() : undefined,
          label: label.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Failed to complete onboarding");
        return;
      }
      router.push(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error saving your profile");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block">
          <span className="text-sm font-medium text-zinc-900">
            1. Claim your @username
          </span>
          <p className="mt-0.5 text-xs text-zinc-500">
            3–20 lowercase letters, numbers, or underscores. Used for your
            permanent pay link.
          </p>
          <div className="mt-2 flex min-h-[44px] items-center rounded-lg border border-zinc-200 bg-white px-3 focus-within:border-zinc-400">
            <span className="font-mono text-sm text-zinc-400">@</span>
            <input
              type="text"
              required
              pattern="[a-z0-9_]{3,20}"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
              }
              placeholder="topsy"
              className="w-full bg-transparent pl-1.5 font-mono text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
            />
          </div>
        </label>
      </div>

      <div>
        <span className="block text-sm font-medium text-zinc-900">
          2. Choose your virtual card tier
        </span>
        <p className="mt-0.5 mb-3 text-xs text-zinc-500">
          Both tiers settle in USD on Solana via Vibed Cards.
        </p>
        <CardTierSelector value={cardType} onChange={setCardType} />
      </div>

      {cardType === "standard" ? (
        <div>
          <label className="block">
            <span className="text-sm font-medium text-zinc-900">
              Mobile number (international E.164 format)
            </span>
            <p className="mt-0.5 text-xs text-zinc-500">
              Required by Vibed for Apple Pay / Google Pay Tap-to-Pay cards.
            </p>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+14155550123"
              className="mt-2 min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 font-mono text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
            />
          </label>
        </div>
      ) : null}

      <div>
        <label className="block">
          <span className="text-xs font-medium text-zinc-700">
            Card label (optional)
          </span>
          <input
            type="text"
            maxLength={50}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Primary SpendPort Card"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
          />
        </label>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-50"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ArrowRight className="h-4 w-4" />
        )}
        <span>Create My SpendPort Card</span>
      </button>
    </form>
  );
}
