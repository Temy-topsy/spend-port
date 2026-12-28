"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Mail, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TopNav } from "@/components/TopNav";

export default function AuthPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loadingMagic, setLoadingMagic] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoadingMagic(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/onboarding`;
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: redirectTo },
      });
      if (otpError) {
        setError(otpError.message);
        return;
      }
      setSentTo(email.trim());
    } catch {
      setError("Unable to send magic link. Check your Supabase configuration.");
    } finally {
      setLoadingMagic(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Demo sign-in failed");
        return;
      }
      router.push(json.redirectTo ?? "/onboarding");
      router.refresh();
    } catch {
      setError("Network error starting demo session");
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto flex max-w-[460px] flex-col px-4 py-16">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-zinc-950">
            Sign in to SpendPort
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            Create your persistent virtual USD Mastercard on Solana. No KYC
            required.
          </p>

          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loadingDemo || loadingMagic}
            className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-50"
          >
            {loadingDemo ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>Continue as Demo User</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              or email magic link
            </span>
            <div className="h-px flex-1 bg-zinc-200" />
          </div>

          {sentTo ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              Magic link sent to{" "}
              <span className="font-mono font-medium">{sentTo}</span>. Open your
              inbox to continue.
            </div>
          ) : (
            <form onSubmit={handleMagicLink} className="space-y-3">
              <label className="block">
                <span className="text-xs font-medium text-zinc-700">
                  Email address
                </span>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="min-h-[44px] w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={loadingMagic || loadingDemo}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                {loadingMagic ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                <span>Send Magic Link</span>
              </button>
            </form>
          )}

          {error ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
