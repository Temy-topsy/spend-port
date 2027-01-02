"use client";

import { useState } from "react";
import Link from "next/link";

interface PayLinkShareCardProps {
  username: string;
}

export function PayLinkShareCard({ username }: PayLinkShareCardProps) {
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "https://spend-port.vercel.app";

  const cleanHost = origin.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const payPath = `/pay/${username}`;
  const fullUrl = `${origin.replace(/\/+$/, "")}${payPath}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <section
      aria-label="Your pay link"
      className="flex flex-col gap-3.5 rounded-[14px] border border-[#E3E4EA] bg-[#FFFFFF] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-[18px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
          Your pay link
        </h2>
        <span className="break-all text-[16px] sm:text-[18px]">
          <span className="text-[#5B5D6B]">{cleanHost}/pay/</span>
          <strong className="font-semibold text-[#0A0A0A]">{username}</strong>
        </span>
        <p className="text-[14px] leading-[1.45] text-[#5B5D6B]">
          Anyone with this link can send demo funds to your card.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopy}
          aria-live="polite"
          className="sp-btn-primary flex min-h-[48px] min-w-[124px] flex-1 items-center justify-center gap-2 px-4 text-[16px] whitespace-nowrap"
        >
          {copied ? (
            <svg
              width="18"
              height="18"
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
          ) : (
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
              <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
              <path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" />
            </svg>
          )}
          <span>{copied ? "Copied" : "Copy link"}</span>
        </button>

        <Link
          href={payPath}
          className="sp-btn-secondary flex min-h-[48px] min-w-[110px] flex-1 items-center justify-center px-5 text-[16px] whitespace-nowrap no-underline"
        >
          Preview
        </Link>
      </div>
    </section>
  );
}
