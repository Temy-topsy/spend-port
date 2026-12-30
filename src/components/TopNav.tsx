"use client";

import { useEffect, useRef, useState } from "react";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isDark = variant === "dark";
  const initial = username ? username.charAt(0).toUpperCase() : "S";

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  return (
    <header
      className={
        isDark
          ? "w-full border-b border-[#26262E] bg-[#0A0A0A] text-[#F9F9F9]"
          : "w-full border-b border-[#E3E4EA] bg-[#FFFFFF] text-[#0A0A0A]"
      }
    >
      <div
        className={`mx-auto flex items-center justify-between gap-3 px-5 py-2.5 sm:px-10 sm:py-3 ${
          maxWidth === "1240" ? "max-w-[1240px]" : "max-w-[1200px]"
        }`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <Link
            href="/"
            aria-label="SpendPort home"
            className="inline-flex min-h-[44px] items-center"
          >
            <BrandLogo
              variant={isDark ? "on-dark" : "on-light"}
              height={26}
            />
          </Link>

          {isDark ? (
            <span className="inline-flex h-[24px] items-center rounded-[6px] border border-[#4A4B57] px-2 text-[13px] leading-none text-[#C9CAD6] sm:h-[26px] sm:text-[14px]">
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
              aria-label={`Webhook log (${webhookCount})`}
              className="sp-btn-text inline-flex min-h-[44px] items-center gap-1.5 px-2.5 text-[15px] font-semibold !text-[#0A0A0A] sm:px-3.5"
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
              <span className="hidden sm:inline">Webhooks</span>
              {webhookCount > 0 ? (
                <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[6px] bg-[#ECEDFF] px-1.5 text-[13px] font-semibold tabular-nums text-[#343BD6]">
                  {webhookCount}
                </span>
              ) : null}
            </button>
          ) : null}

          {username ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label={`Account: @${username}`}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-[10px] px-2 text-[15px] font-semibold sm:px-3 ${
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
              </button>

              {menuOpen ? (
                <div className="absolute right-0 top-[52px] z-40 w-48 rounded-[12px] border border-[#E3E4EA] bg-[#FFFFFF] p-1.5 shadow-[0_12px_32px_rgba(6,6,14,0.12)]">
                  <div className="border-b border-[#E3E4EA] px-3 py-2 text-[14px] font-semibold text-[#0A0A0A]">
                    @{username}
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-[8px] px-3 text-[15px] font-medium text-[#0A0A0A] no-underline hover:bg-[#F1F1F5]"
                  >
                    Dashboard
                  </Link>
                  {showSignOut && onSignOut ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex min-h-[44px] w-full items-center rounded-[8px] border-0 bg-transparent px-3 text-left text-[15px] font-medium text-[#B4232F] hover:bg-[#FDECEE]"
                    >
                      Sign out
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/auth"
              className={`inline-flex min-h-[44px] items-center rounded-[10px] px-4 text-[15px] font-semibold no-underline ${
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
