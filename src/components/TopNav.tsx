import Link from "next/link";
import { Webhook } from "lucide-react";

interface TopNavProps {
  username?: string | null;
  webhookCount?: number;
  onOpenWebhooks?: () => void;
  showSignOut?: boolean;
  onSignOut?: () => void;
}

export function TopNav({
  username,
  webhookCount,
  onOpenWebhooks,
  showSignOut,
  onSignOut,
}: TopNavProps) {
  return (
    <header className="w-full border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-base font-semibold tracking-tight text-zinc-950"
          >
            SpendPort
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-700">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            SANDBOX
          </span>
        </div>

        <div className="flex items-center gap-3">
          {username ? (
            <span className="hidden font-mono text-xs text-zinc-500 sm:inline">
              @{username}
            </span>
          ) : null}

          {typeof webhookCount === "number" && onOpenWebhooks ? (
            <button
              type="button"
              onClick={onOpenWebhooks}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50"
            >
              <Webhook className="h-3.5 w-3.5 text-emerald-600" />
              <span>Webhooks</span>
              <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-zinc-700">
                {webhookCount}
              </span>
            </button>
          ) : null}

          {showSignOut && onSignOut ? (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/auth"
              className="min-h-[36px] inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
