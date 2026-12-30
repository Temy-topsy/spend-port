"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo, StatusLabel } from "@/components/ui/Primitives";

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCallbackError =
    searchParams.get("error") === "auth_callback_failed" ||
    searchParams.get("expired") === "true";

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [loadingMagic, setLoadingMagic] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [showExpired, setShowExpired] = useState(isCallbackError);

  async function sendMagicLink(targetEmail: string) {
    const trimmed = targetEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setEmailError(null);
    setLoadingMagic(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/onboarding`;
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { emailRedirectTo: redirectTo },
      });
      if (otpError) {
        setEmailError(otpError.message);
        return;
      }
      setShowExpired(false);
      setSentTo(trimmed);
    } catch {
      setEmailError("Could not send sign-in link. Try again.");
    } finally {
      setLoadingMagic(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    await sendMagicLink(email);
  }

  async function handleDemoLogin() {
    setEmailError(null);
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setEmailError(json?.error?.message ?? "Could not open the demo.");
        return;
      }
      router.push(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setEmailError("Could not reach the server. Try again.");
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0A0A0A] lg:flex">
      {/* Left Form Column */}
      <div className="flex flex-1 flex-col px-5 pb-10 pt-3 sm:px-12 sm:pb-12 sm:pt-6">
        <header className="flex items-center justify-between sm:justify-start sm:gap-3.5">
          <Link
            href="/"
            aria-label="SpendPort home"
            className="inline-flex min-h-[44px] items-center"
          >
            <BrandLogo variant="on-light" height={28} />
          </Link>
          <StatusLabel tone="sandbox">Sandbox</StatusLabel>
        </header>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          {showExpired ? (
            /* Sign-in link expired state */
            <div className="flex flex-col gap-6">
              <span className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#FFF3DC] text-[#8A4B00]">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="7" />
                  <path d="M10 6v4l2.6 1.8" />
                </svg>
              </span>

              <div className="flex flex-col gap-2">
                <h1 className="font-heading text-[30px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
                  That link has expired
                </h1>
                <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
                  Sign-in links work once, for 15 minutes. Enter your email to
                  get a fresh one.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowExpired(false)}
                className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
              >
                Send a new link
              </button>

              <button
                type="button"
                onClick={() => void handleDemoLogin()}
                disabled={loadingDemo}
                className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
              >
                {loadingDemo ? "Opening demo…" : "Open the demo instead"}
              </button>
            </div>
          ) : sentTo ? (
            /* Check your email state */
            <div className="flex flex-col gap-6">
              <span className="flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#ECEDFF] text-[#343BD6]">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="14" height="10.5" rx="1.8" />
                  <path d="M3.5 6.2L10 11l6.5-4.8" />
                </svg>
              </span>

              <div className="flex flex-col gap-2.5">
                <h1 className="font-heading text-[32px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
                  Check your email
                </h1>
                <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
                  We sent a link to{" "}
                  <strong className="font-semibold text-[#0A0A0A]">
                    {sentTo}
                  </strong>
                  . It works once and expires in 15 minutes.
                </p>
              </div>

              <Link
                href="/onboarding"
                className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px] no-underline"
              >
                I&apos;ve opened it
              </Link>

              <div className="-ml-3.5 flex flex-wrap gap-x-2 gap-y-1">
                <button
                  type="button"
                  disabled={loadingMagic}
                  onClick={() => void sendMagicLink(sentTo)}
                  className="sp-btn-text min-h-[44px] px-3.5 text-[15px]"
                >
                  {loadingMagic ? "Sending…" : "Send it again"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSentTo(null);
                    setEmailError(null);
                  }}
                  className="sp-btn-text min-h-[44px] px-3.5 text-[15px]"
                >
                  Use a different email
                </button>
              </div>

              <p className="text-[15px] leading-[1.5] text-[#5B5D6B]">
                Nothing after a minute? Look in spam.
              </p>
            </div>
          ) : (
            /* Default sign-in form */
            <div className="flex flex-col gap-7">
              <div className="flex flex-col gap-2.5">
                <h1 className="font-heading text-[36px] font-semibold leading-[1.06] tracking-[-0.028em] text-[#0A0A0A] sm:text-[40px]">
                  Get your pay link
                </h1>
                <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
                  New or returning, enter your email and we&apos;ll send a
                  sign-in link. No password, no KYC.
                </p>
              </div>

              <form
                onSubmit={handleFormSubmit}
                noValidate
                className="flex flex-col gap-3.5"
              >
                <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className={`h-[52px] rounded-[10px] border bg-[#FFFFFF] px-4 text-[17px] font-normal text-[#0A0A0A] ${
                      emailError ? "border-[#B4232F]" : "border-[#CFD0DA]"
                    }`}
                  />
                </label>

                {emailError ? (
                  <p role="alert" className="text-[15px] text-[#B4232F]">
                    {emailError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={loadingMagic || loadingDemo}
                  className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
                >
                  {loadingMagic ? "Sending…" : "Email me a link"}
                </button>
              </form>

              <div className="flex flex-col gap-3.5 border-t border-[#E3E4EA] pt-6">
                <button
                  type="button"
                  onClick={() => void handleDemoLogin()}
                  disabled={loadingDemo || loadingMagic}
                  className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
                >
                  {loadingDemo ? "Opening demo…" : "Open the demo instead"}
                </button>
                <p className="text-[15px] leading-[1.5] text-[#5B5D6B]">
                  Opens a funded sandbox card. Nothing to fill in.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Desktop Right Image Column */}
      <div className="relative hidden flex-1 lg:block">
        <img
          src="/images/open-door-stairs.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[55%_50%]"
        />
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9F9F9] px-5 py-12">
          <div className="mx-auto max-w-[420px] space-y-4">
            <div className="h-10 w-48 rounded-[10px] bg-[#E6E7EE]" />
            <div className="h-14 w-full rounded-[10px] bg-[#E6E7EE]" />
          </div>
        </div>
      }
    >
      <AuthContent />
    </Suspense>
  );
}
