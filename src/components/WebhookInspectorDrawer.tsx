"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, ShieldCheck, X } from "lucide-react";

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
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25">
      <div className="flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Webhook Inspector
            </h2>
            <p className="font-mono text-[11px] text-zinc-500">
              POST /api/webhooks/vibed • X-Vibed-Signature
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close webhook inspector"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {events.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-200 py-10 text-center text-xs text-zinc-500">
              No Vibed webhook deliveries recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {events.map((evt) => {
                const isOpen = expandedId === evt.id;
                return (
                  <div
                    key={evt.id}
                    className="rounded-lg border border-zinc-200 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isOpen ? null : evt.id)
                      }
                      className="flex w-full items-center justify-between gap-2 p-3 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium text-zinc-900">
                            {evt.event_type}
                          </span>
                          {evt.signature_verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
                              <ShieldCheck className="h-3 w-3" />
                              HMAC-SHA256 Verified
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">
                          {new Date(evt.received_at).toLocaleTimeString()} •{" "}
                          {evt.vibed_event_id}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                      )}
                    </button>

                    {isOpen ? (
                      <pre className="max-h-64 overflow-auto border-t border-zinc-100 bg-zinc-50 p-3 font-mono text-[11px] leading-relaxed text-zinc-700">
                        {JSON.stringify(evt.payload, null, 2)}
                      </pre>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
