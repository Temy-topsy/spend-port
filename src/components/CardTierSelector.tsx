"use client";

import { Globe, Smartphone } from "lucide-react";

interface CardTierSelectorProps {
  value: "online" | "standard";
  onChange: (value: "online" | "standard") => void;
}

export function CardTierSelector({ value, onChange }: CardTierSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button
        type="button"
        onClick={() => onChange("online")}
        className={`flex min-h-[112px] flex-col items-start justify-between rounded-xl border p-4 text-left transition-colors ${
          value === "online"
            ? "border-zinc-900 bg-zinc-50/70"
            : "border-zinc-200 bg-white hover:border-zinc-300"
        }`}
      >
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-zinc-900" />
            <span className="text-sm font-medium text-zinc-950">
              Online Card
            </span>
          </div>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600">
            type: online
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-zinc-600">
          Email only, no phone required. Built for SaaS, subscriptions, and
          online checkout.
        </p>
      </button>

      <button
        type="button"
        onClick={() => onChange("standard")}
        className={`flex min-h-[112px] flex-col items-start justify-between rounded-xl border p-4 text-left transition-colors ${
          value === "standard"
            ? "border-zinc-900 bg-zinc-50/70"
            : "border-zinc-200 bg-white hover:border-zinc-300"
        }`}
      >
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-zinc-900" />
            <span className="text-sm font-medium text-zinc-950">
              Tap-to-Pay Card
            </span>
          </div>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600">
            type: standard
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-zinc-600">
          Requires international mobile number. Apple Pay and Google Pay
          wallet provisioning ready.
        </p>
      </button>
    </div>
  );
}
