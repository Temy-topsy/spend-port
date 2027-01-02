"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/ui/Primitives";

type AuthMode = "signup" | "signin";

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode: AuthMode =
    searchParams.get("mode") === "signin" ? "signin" : "signup";
  const isCallbackError = searchParams.get("error") === "auth_callback_failed";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(
    isCallbackError ? "Google sign-in could not be completed. Try again." : null
  );
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setFormError("Password must be at least 6 characters.");
      return;
    }

    setFormError(null);
    setLoadingSubmit(true);

    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail, password }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json?.error?.message ?? "Could not create account.");
          return;
        }
        router.push(json.redirectTo ?? "/onboarding");
        router.refresh();
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setFormError(
          error.message.toLowerCase().includes("invalid login")
            ? "Wrong email or password."
            : error.message
        );
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch {
      setFormError("Could not reach the server. Try again.");
    } finally {
      setLoadingSubmit(false);
    }
  }

  async function handleGoogleAuth() {
    setFormError(null);
    setLoadingGoogle(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        setFormError(error.message);
        setLoadingGoogle(false);
      }
    } catch {
      setFormError("Could not start Google sign-in. Try again.");
      setLoadingGoogle(false);
    }
  }

  async function handleDemoLogin() {
    setFormError(null);
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json?.error?.message ?? "Could not open the demo.");
        return;
      }
      router.push(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setFormError("Could not reach the server. Try again.");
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
        </header>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <div className="flex flex-col gap-7">
            <div className="flex flex-col gap-2.5">
              <h1 className="font-heading text-[36px] font-semibold leading-[1.06] tracking-[-0.028em] text-[#0A0A0A] sm:text-[40px]">
                {mode === "signup" ? "Get your pay link" : "Welcome back"}
              </h1>
              <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
                {mode === "signup"
                  ? "Create your account with email and password. Instant access, no email verification needed."
                  : "Sign in with your email and password to open your card dashboard."}
              </p>
            </div>

            {/* Continue with Google (handles both sign-up and sign-in) */}
            <button
              type="button"
              onClick={() => void handleGoogleAuth()}
              disabled={loadingGoogle || loadingSubmit || loadingDemo}
              className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center gap-2.5 px-5 text-[16px]"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>
                {loadingGoogle ? "Connecting to Google…" : "Continue with Google"}
              </span>
            </button>

            <div className="flex items-center gap-3 text-[13px] text-[#5B5D6B]">
              <span className="h-px flex-1 bg-[#E3E4EA]" />
              <span>or with email</span>
              <span className="h-px flex-1 bg-[#E3E4EA]" />
            </div>

            {/* Sign Up / Sign In Switch */}
            <div
              role="group"
              aria-label="Account mode"
              className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#EAEAF1] p-1"
            >
              <button
                type="button"
                aria-pressed={mode === "signup"}
                onClick={() => {
                  setMode("signup");
                  setFormError(null);
                }}
                className={`min-h-[44px] rounded-[7px] text-[15px] font-semibold ${
                  mode === "signup"
                    ? "bg-[#FFFFFF] text-[#0A0A0A] shadow-[0_1px_2px_rgba(10,10,20,0.14)]"
                    : "bg-transparent text-[#5B5D6B]"
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                aria-pressed={mode === "signin"}
                onClick={() => {
                  setMode("signin");
                  setFormError(null);
                }}
                className={`min-h-[44px] rounded-[7px] text-[15px] font-semibold ${
                  mode === "signin"
                    ? "bg-[#FFFFFF] text-[#0A0A0A] shadow-[0_1px_2px_rgba(10,10,20,0.14)]"
                    : "bg-transparent text-[#5B5D6B]"
                }`}
              >
                Sign in
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              noValidate
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className={`h-[52px] rounded-[10px] border bg-[#FFFFFF] px-4 text-[17px] font-normal text-[#0A0A0A] ${
                    formError ? "border-[#B4232F]" : "border-[#CFD0DA]"
                  }`}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
                Password
                <span
                  className={`flex h-[52px] items-center rounded-[10px] border bg-[#FFFFFF] px-4 ${
                    formError ? "border-[#B4232F]" : "border-[#CFD0DA]"
                  }`}
                >
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={
                      mode === "signup"
                        ? "At least 6 characters"
                        : "Enter your password"
                    }
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    className="w-full min-w-0 flex-1 border-0 bg-transparent text-[17px] font-normal text-[#0A0A0A] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="ml-2 text-[14px] font-semibold text-[#5B5D6B] hover:text-[#0A0A0A]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </span>
              </label>

              {formError ? (
                <p role="alert" className="text-[15px] text-[#B4232F]">
                  {formError}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loadingSubmit || loadingGoogle || loadingDemo}
                className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
              >
                {loadingSubmit
                  ? mode === "signup"
                    ? "Creating account…"
                    : "Signing in…"
                  : mode === "signup"
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <div className="flex flex-col gap-3.5 border-t border-[#E3E4EA] pt-6">
              <button
                type="button"
                onClick={() => void handleDemoLogin()}
                disabled={loadingDemo || loadingSubmit || loadingGoogle}
                className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
              >
                {loadingDemo ? "Opening demo…" : "Open the demo instead"}
              </button>
              <p className="text-[15px] leading-[1.5] text-[#5B5D6B]">
                Opens a pre-funded demo card. Nothing to fill in.
              </p>
            </div>
          </div>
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
