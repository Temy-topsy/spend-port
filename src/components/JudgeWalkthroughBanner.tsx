"use client";

import { useState } from "react";

interface JudgeWalkthroughBannerProps {
  hasCardFunded: boolean;
  hasTestPurchase: boolean;
  hasSeenWebhooks: boolean;
  onAddMoney: () => void;
  onMakeTestPurchase: () => void;
  onOpenWebhooks: () => void;
  busyPurchase?: boolean;
}

export function JudgeWalkthroughBanner({
  hasCardFunded,
  hasTestPurchase,
  hasSeenWebhooks,
  onAddMoney,
  onMakeTestPurchase,
  onOpenWebhooks,
  busyPurchase = false,
}: JudgeWalkthroughBannerProps) {
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  const doneCount = [hasCardFunded, hasTestPurchase, hasSeenWebhooks].filter(
    Boolean
  ).length;

  return (
    <section
      aria-label="60-second test"
      className="flex flex-col gap-1 rounded-[14px] bg-[#ECEDFF] px-5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-9 sm:gap-y-1 sm:py-3 sm:pl-6 sm:pr-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <strong className="whitespace-nowrap text-[16px] font-semibold text-[#0A0A0A]">
          60-second test, {doneCount} of 3
        </strong>
        <button
          type="button"
          onClick={() => setHidden(true)}
          aria-label="Hide the test guide"
          className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#5B5D6B] hover:bg-[#FFFFFF]/60 sm:hidden"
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
          >
            <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
          </svg>
        </button>
      </div>

      <ol className="m-0 flex flex-1 list-none flex-col gap-x-8 p-0 sm:flex-row sm:flex-wrap">
        <li>
          <span className="flex min-h-[44px] items-center gap-2.5 text-[16px] text-[#0A0A0A]">
            {hasCardFunded ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4B53FF] text-[#FFFFFF]">
                <svg
                  width="16"
                  height="16"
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
            ) : (
              <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[#8C8E9C]" />
            )}
            {hasCardFunded ? (
              <span>Card funded</span>
            ) : (
              <button
                type="button"
                onClick={onAddMoney}
                className="min-h-[44px] border-0 bg-transparent p-0 text-left font-semibold text-[#343BD6] hover:text-[#14163F]"
              >
                Fund your card
              </button>
            )}
          </span>
        </li>

        <li>
          <span className="flex min-h-[44px] items-center gap-2.5 text-[16px] text-[#0A0A0A]">
            {hasTestPurchase ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4B53FF] text-[#FFFFFF]">
                <svg
                  width="16"
                  height="16"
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
            ) : (
              <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[#8C8E9C]" />
            )}
            {hasTestPurchase ? (
              <span>$15 purchase tested</span>
            ) : (
              <button
                type="button"
                disabled={busyPurchase || !hasCardFunded}
                onClick={onMakeTestPurchase}
                className="min-h-[44px] border-0 bg-transparent p-0 text-left font-semibold text-[#343BD6] hover:text-[#14163F] disabled:opacity-50"
              >
                {busyPurchase ? "Running $15 purchase…" : "Make a $15 purchase"}
              </button>
            )}
          </span>
        </li>

        <li>
          <span className="flex min-h-[44px] items-center gap-2.5 text-[16px] text-[#0A0A0A]">
            {hasSeenWebhooks ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4B53FF] text-[#FFFFFF]">
                <svg
                  width="16"
                  height="16"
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
            ) : (
              <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[#8C8E9C]" />
            )}
            <button
              type="button"
              onClick={onOpenWebhooks}
              className="min-h-[44px] border-0 bg-transparent p-0 text-left font-semibold text-[#343BD6] hover:text-[#14163F]"
            >
              See its webhook
            </button>
          </span>
        </li>
      </ol>

      <button
        type="button"
        onClick={() => setHidden(true)}
        aria-label="Hide the test guide"
        className="hidden h-11 w-11 items-center justify-center rounded-[10px] text-[#5B5D6B] hover:bg-[#FFFFFF]/60 sm:flex"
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
        >
          <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
        </svg>
      </button>
    </section>
  );
}
