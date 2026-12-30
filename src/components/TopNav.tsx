"use client";

import Link from "next/link";
import { BrandLogo, StatusLabel } from "@/components/ui/Primitives";

interface TopNavProps {
  username?: string | null;
  webhookCount?: number;
  onOpenWebhooks?: () => void;
  showSignOut?: boolean;
  onSignOut?: () => void;
  variant?: "light" | "dark";
  maxWidth?: "1200" | "1240";
}

export function TopNav({
  username,
  webhookCount,
  onOpenWebhooks,
  showSignOut,
  onSignOut,
  variant = "light",
  maxWidth = "1200",
}: TopNavProps) {
  const isDark = variant === "dark";
  const initial = username ? username.charAt(0).toUpperCase() : "S";

  return (
    <header
      className={
        isDark
          ? "w-full border-b border-[#26262E] bg-[#0A0A0A] text-[#F9F9F9]"
          : "w-full border-b border-[#E3E4EA] bg-[#FFFFFF] text-[#0A0A0A]"
      }
    >
      <div
        className={`mx-auto flex items-center justify-between gap-3 px-5 py-3 sm:px-10 ${
          maxWidth === "1240" ? "max-w-[1240px]" : "max-w-[1200px]"
        }`}
      >
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            aria-label="SpendPort home"
            className="inline-flex min-h-[44px] items-center"
          >
            <BrandLogo
              variant={isDark ? "on-dark" : "on-light"}
              height={28}
            />
          </Link>

          {isDark ? (
            <span className="inline-flex h-[26px] items-center rounded-[6px] border border-[#4A4B57] px-[9px] text-[14px] leading-none text-[#C9CAD6]">
              Sandbox
            </span>
          ) : (
            <StatusLabel tone="sandbox">Sandbox</StatusLabel>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {typeof webhookCount === "number" && onOpenWebhooks ? (
            <button
              type="button"
              onClick={onOpenWebhooks}
              className="sp-btn-text inline-flex min-h-[44px] items-center gap-2 px-3.5 text-[15px] font-semibold !text-[#0A0A0A]"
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
                <path d="M7 6l-4 4 4 4M13 6l4 4-4 4" />
              </svg>
              <span>Webhooks</span>
              {webhookCount > 0 ? (
                <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[6px] bg-[#ECEDFF] px-1.5 text-[13px] font-semibold tabular-nums text-[#343BD6]">
                  {webhookCount}
                </span>
              ) : null}
            </button>
          ) : null}

          {username ? (
            <div className="flex items-center gap-1">
              <Link
                href="/dashboard"
                aria-label={`Account: @${username}`}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-[10px] px-3 text-[15px] font-semibold ${
                  isDark
                    ? "text-[#F9F9F9] hover:bg-[#26262E]"
                    : "text-[#0A0A0A] hover:bg-[#F1F1F5]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#14163F] text-[14px] font-semibold text-[#F9F9F9]"
                >
                  {initial}
                </span>
                <span className="hidden sm:inline">@{username}</span>
              </Link>

              {showSignOut && onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[44px] items-center rounded-[10px] px-3 text-[15px] font-medium text-[#5B5D6B] hover:bg-[#F1F1F5] hover:text-[#0A0A0A]"
                >
                  Sign out
                </button>
              ) : null}
            </div>
          ) : (
            <Link
              href="/auth"
              className={`inline-flex min-h-[44px] items-center rounded-[10px] px-4 text-[15px] font-semibold ${
                isDark
                  ? "text-[#F9F9F9] hover:bg-[#26262E]"
                  : "text-[#0A0A0A] hover:bg-[#F1F1F5]"
              }`}
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
