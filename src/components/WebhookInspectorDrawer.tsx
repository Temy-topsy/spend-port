"use client";

import { useEffect, useState } from "react";

export interface WebhookEventItem {
  id: string;
  vibed_event_id: string;
  event_type: string;
  signature_verified: boolean;
  payload: Record<string, unknown>;
  received_at: string;
}

interface WebhookInspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  events: WebhookEventItem[];
}

export function WebhookInspectorDrawer({
  open,
  onClose,
  events,
}: WebhookInspectorDrawerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    events[0]?.id ?? null
  );

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#06060E]/50 sm:items-stretch"
    >
      <section
        role="dialog"
        aria-label="Webhook log"
        className="flex max-h-[85vh] w-full flex-col gap-4 rounded-t-[18px] bg-[#FFFFFF] px-5 py-6 sm:h-full sm:max-h-full sm:w-[480px] sm:rounded-none sm:px-8 sm:py-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-[24px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
              Webhook log
            </h2>
            <p className="text-[15px] leading-[1.5] text-[#5B5D6B]">
              What Vibed told SpendPort, newest first.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close webhook log"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-[#0A0A0A] hover:bg-[#F1F1F5]"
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

        <div className="flex-1 overflow-y-auto">
          {events.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#E3E4EA] py-10 text-center text-[15px] text-[#5B5D6B]">
              No webhook events recorded yet.
            </div>
          ) : (
            <ul className="m-0 list-none p-0">
              {events.map((evt) => {
                const isOpen = expandedId === evt.id;
                return (
                  <li key={evt.id} className="border-t border-[#E3E4EA]">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedId(isOpen ? null : evt.id)}
                      className="flex min-h-[60px] w-full items-center gap-3 border-0 bg-transparent p-0 text-left text-[#0A0A0A]"
                    >
                      <span className="min-w-0 flex-1 truncate font-mono text-[15px]">
                        {evt.event_type}
                      </span>
                      <span className="text-[15px] tabular-nums text-[#5B5D6B]">
                        {new Date(evt.received_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: false,
                        })}
                      </span>
                      <span className="flex text-[#5B5D6B]">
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
                          className={isOpen ? "rotate-180" : ""}
                        >
                          <path d="M5.5 8l4.5 4.5L14.5 8" />
                        </svg>
                      </span>
                    </button>

                    {isOpen ? (
                      <div className="flex flex-col gap-2.5 pb-4">
                        {evt.signature_verified ? (
                          <span className="flex items-center gap-1.5 text-[15px] text-[#343BD6]">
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
                            Signature matches (HMAC-SHA256)
                          </span>
                        ) : null}
                        <pre className="m-0 overflow-x-auto rounded-[10px] bg-[#0A0A0A] p-4 font-mono text-[14px] leading-[1.6] text-[#D5D6E0]">
                          {JSON.stringify(evt.payload, null, 2)}
                        </pre>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
