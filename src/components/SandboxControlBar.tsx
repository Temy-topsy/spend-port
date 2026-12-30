"use client";

import { StatusLabel } from "@/components/ui/Primitives";
import type { CardRecord } from "./VirtualCardDisplay";

interface SandboxControlBarProps {
  card: CardRecord;
  webhookCount: number;
  busyAction: string | null;
  feedback?: { tone: "info" | "error"; text: string } | null;
  onSimulateApprove: () => void;
  onSimulateDecline: () => void;
  onOpenWebhooks: () => void;
  onResetDemo: () => void;
}

export function SandboxControlBar({
  card,
  webhookCount,
  busyAction,
  feedback,
  onSimulateApprove,
  onSimulateDecline,
  onOpenWebhooks,
  onResetDemo,
}: SandboxControlBarProps) {
  const isIssued = Boolean(card.vibed_card_id);
  const isClosed = card.status === "closed" || card.status === "failed";

  return (
    <section
      aria-label="Test your card"
      className="flex flex-col gap-3.5 rounded-[14px] border border-[#E3E4EA] bg-[#FFFFFF] px-5 pb-3.5 pt-5 sm:px-6 sm:pt-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-[18px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
          Test your card
        </h2>
        <StatusLabel tone="sandbox">Sandbox</StatusLabel>
      </div>

      <div>
        <div className="flex items-center justify-between gap-3.5 border-t border-[#E3E4EA] py-3.5">
          <span className="flex flex-col">
            <strong className="text-[16px] font-semibold text-[#0A0A0A]">
              Buy something
            </strong>
            <span className="text-[15px] leading-[1.4] text-[#5B5D6B]">
              $15.00 at Spotify
            </span>
          </span>
          <button
            type="button"
            aria-label="Test a $15 purchase"
            disabled={busyAction !== null || !isIssued || isClosed}
            onClick={onSimulateApprove}
            className="sp-btn-secondary min-h-[44px] px-3.5 text-[15px]"
          >
            {busyAction === "tx-approved" ? "Buying…" : "Buy"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3.5 border-t border-[#E3E4EA] py-3.5">
          <span className="flex flex-col">
            <strong className="text-[16px] font-semibold text-[#0A0A0A]">
              Go over the balance
            </strong>
            <span className="text-[15px] leading-[1.4] text-[#5B5D6B]">
              $500.00, gets declined
            </span>
          </span>
          <button
            type="button"
            aria-label="Test a $500 decline"
            disabled={busyAction !== null || !isIssued || isClosed}
            onClick={onSimulateDecline}
            className="sp-btn-secondary min-h-[44px] px-3.5 text-[15px]"
          >
            {busyAction === "tx-declined" ? "Trying…" : "Try"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3.5 border-t border-[#E3E4EA] py-3.5">
          <span className="flex flex-col">
            <strong className="text-[16px] font-semibold text-[#0A0A0A]">
              Webhook log
            </strong>
            <span className="text-[15px] leading-[1.4] tabular-nums text-[#5B5D6B]">
              {webhookCount} {webhookCount === 1 ? "event" : "events"}, all
              signed
            </span>
          </span>
          <button
            type="button"
            aria-label="Open webhook log"
            onClick={onOpenWebhooks}
            className="sp-btn-secondary min-h-[44px] px-3.5 text-[15px]"
          >
            Open
          </button>
        </div>

        <div className="flex items-center justify-between gap-3.5 border-t border-[#E3E4EA] py-3.5">
          <span className="flex flex-col">
            <strong className="text-[16px] font-semibold text-[#0A0A0A]">
              Start over
            </strong>
            <span className="text-[15px] leading-[1.4] text-[#5B5D6B]">
              Puts the demo back
            </span>
          </span>
          <button
            type="button"
            aria-label="Reset the demo"
            disabled={busyAction !== null}
            onClick={onResetDemo}
            className="sp-btn-secondary min-h-[44px] px-3.5 text-[15px]"
          >
            {busyAction === "reset" ? "Resetting…" : "Reset"}
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          className={`rounded-[10px] px-3.5 py-2.5 text-[15px] ${
            feedback.tone === "error"
              ? "bg-[#FDECEE] text-[#B4232F]"
              : "bg-[#ECEDFF] text-[#343BD6]"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}
    </section>
  );
}
