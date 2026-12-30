"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo, StatusLabel } from "@/components/ui/Primitives";
import { CARD_FEES, formatUsd } from "@/lib/fees";

export function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState("");
  const [availability, setAvailability] = useState<{
    status: "idle" | "checking" | "available" | "taken" | "invalid";
    suggestion?: string;
    message?: string;
  }>({ status: "idle" });

  const [cardType, setCardType] = useState<"online" | "standard">("online");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 300ms debounced username availability check
  useEffect(() => {
    const cleaned = username.trim().toLowerCase();
    if (!cleaned) {
      setAvailability({ status: "idle" });
      return;
    }
    if (cleaned.length < 3) {
      setAvailability({
        status: "invalid",
        message: "Use at least 3 letters, numbers or underscores.",
      });
      return;
    }

    const controller = new AbortController();
    setAvailability({ status: "checking" });
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/username/check?username=${encodeURIComponent(cleaned)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        if (json.available) {
          setAvailability({ status: "available" });
        } else if (json.suggestion) {
          setAvailability({
            status: "taken",
            suggestion: json.suggestion,
            message: "That name is taken.",
          });
        } else {
          setAvailability({
            status: "invalid",
            message: json.reason ?? "Choose a different name.",
          });
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setAvailability({ status: "idle" });
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username]);

  function handleContinueStep1(e: React.FormEvent) {
    e.preventDefault();
    if (availability.status !== "available") return;
    setError(null);
    setStep(2);
  }

  async function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          cardType,
          phone: cardType === "standard" ? phone.trim() : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Could not create your card.");
        return;
      }
      router.push(json.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const previewHandle = username.trim() || "yourname";
  const selectedFee =
    cardType === "standard"
      ? CARD_FEES.standard.issueUsd
      : CARD_FEES.online.issueUsd;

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

        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-8">
          {step === 1 ? (
            <form
              onSubmit={handleContinueStep1}
              className="flex flex-col gap-7"
            >
              <div className="flex flex-col gap-2.5">
                <p className="text-[15px] text-[#5B5D6B]">Step 1 of 2</p>
                <h1 className="font-heading text-[34px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A0A0A] sm:text-[40px]">
                  Choose your pay link
                </h1>
                <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
                  Clients will see this name when they pay you. It can&apos;t be
                  changed later.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
                  Your name on the link
                  <span
                    className={`flex h-[56px] items-center rounded-[10px] border bg-[#FFFFFF] px-4 text-[18px] ${
                      availability.status === "taken" ||
                      availability.status === "invalid"
                        ? "border-[#B4232F]"
                        : "border-[#CFD0DA]"
                    }`}
                  >
                    <span className="font-normal text-[#5B5D6B]">/pay/</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) =>
                        setUsername(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9_]/g, "")
                        )
                      }
                      placeholder="yourname"
                      maxLength={20}
                      autoCapitalize="none"
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full min-w-0 flex-1 border-0 bg-transparent text-[18px] font-semibold text-[#0A0A0A] outline-none"
                    />
                  </span>
                </label>

                <div aria-live="polite" className="min-h-[48px] text-[15px]">
                  {availability.status === "checking" ? (
                    <span className="text-[#5B5D6B]">Checking…</span>
                  ) : availability.status === "available" ? (
                    <span className="flex items-center gap-1.5 text-[#343BD6]">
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
                      <span>{username} is available</span>
                    </span>
                  ) : availability.status === "taken" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[#B4232F]">
                        {availability.message}
                      </span>
                      {availability.suggestion ? (
                        <button
                          type="button"
                          onClick={() => setUsername(availability.suggestion!)}
                          className="border-0 bg-transparent p-0 font-semibold text-[#343BD6] underline"
                        >
                          Use {availability.suggestion}
                        </button>
                      ) : null}
                    </div>
                  ) : availability.status === "invalid" ? (
                    <span className="text-[#B4232F]">
                      {availability.message}
                    </span>
                  ) : null}
                </div>
              </div>

              <button
                type="submit"
                disabled={availability.status !== "available"}
                className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
              >
                Continue
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateCard} className="flex flex-col gap-6">
              <div className="flex flex-col gap-2.5">
                <div className="-ml-3 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    aria-label="Back to step 1"
                    className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#0A0A0A] hover:bg-[#F1F1F5]"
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
                      <path d="M16 10H4M9 5l-5 5 5 5" />
                    </svg>
                  </button>
                  <p className="text-[15px] text-[#5B5D6B]">Step 2 of 2</p>
                </div>
                <h1 className="font-heading text-[34px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A0A0A] sm:text-[40px]">
                  Choose your card
                </h1>
              </div>

              <div
                role="radiogroup"
                aria-label="Card type"
                className="flex flex-col gap-3"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={cardType === "online"}
                  onClick={() => setCardType("online")}
                  className={`flex items-start gap-3.5 rounded-[12px] border bg-[#FFFFFF] p-[18px] text-left text-[#0A0A0A] ${
                    cardType === "online"
                      ? "border-[#4B53FF] shadow-[inset_0_0_0_1px_#4B53FF]"
                      : "border-[#CFD0DA] hover:bg-[#F1F1F5]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-5 w-5 shrink-0 rounded-full ${
                      cardType === "online"
                        ? "border-[6px] border-[#4B53FF]"
                        : "border-2 border-[#8C8E9C]"
                    }`}
                  />
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="flex justify-between gap-3 text-[17px] font-semibold">
                      <span>Online Card</span>
                      <span className="tabular-nums">$10.05</span>
                    </span>
                    <span className="text-[15px] leading-[1.45] text-[#5B5D6B]">
                      For subscriptions, software and online shops. Needs only
                      your email.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={cardType === "standard"}
                  onClick={() => setCardType("standard")}
                  className={`flex items-start gap-3.5 rounded-[12px] border bg-[#FFFFFF] p-[18px] text-left text-[#0A0A0A] ${
                    cardType === "standard"
                      ? "border-[#4B53FF] shadow-[inset_0_0_0_1px_#4B53FF]"
                      : "border-[#CFD0DA] hover:bg-[#F1F1F5]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-5 w-5 shrink-0 rounded-full ${
                      cardType === "standard"
                        ? "border-[6px] border-[#4B53FF]"
                        : "border-2 border-[#8C8E9C]"
                    }`}
                  />
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="flex justify-between gap-3 text-[17px] font-semibold">
                      <span>Tap-to-Pay Card</span>
                      <span className="tabular-nums">$20.10</span>
                    </span>
                    <span className="text-[15px] leading-[1.45] text-[#5B5D6B]">
                      Also works in shops with Apple Pay and Google Pay. Needs a
                      mobile number.
                    </span>
                  </span>
                </button>
              </div>

              {cardType === "standard" ? (
                <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
                  Mobile number
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+14155550123"
                    className="h-[52px] rounded-[10px] border border-[#CFD0DA] bg-[#FFFFFF] px-4 text-[17px] font-normal tabular-nums text-[#0A0A0A]"
                  />
                  <span className="text-[14px] font-normal text-[#5B5D6B]">
                    Include your country code, e.g. +1 or +44.
                  </span>
                </label>
              ) : null}

              <div className="rounded-[12px] bg-[#ECEDFF] px-[18px] py-4 text-[15px] leading-[1.5] text-[#0A0A0A]">
                <strong className="font-semibold">Nothing to pay now.</strong>{" "}
                The {formatUsd(selectedFee)} card fee is only charged with your
                first payment, once.
              </div>

              {error ? (
                <p role="alert" className="text-[15px] text-[#B4232F]">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
              >
                {submitting ? "Creating…" : "Create my card"}
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Desktop Right Live Preview Column */}
      <aside className="hidden flex-1 flex-col items-center justify-center gap-5 bg-[#F1F1F5] p-12 lg:flex">
        <div
          className="relative isolate w-full max-w-[420px] overflow-hidden rounded-[16px] bg-[#26284F] text-[#F9F9F9]"
          style={{ aspectRatio: "1.586 / 1" }}
        >
          <img
            src="/images/card-line-pattern.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-[0.22] mix-blend-screen"
          />
          <div className="absolute inset-0 flex flex-col justify-between p-[7%_7.5%]">
            <div className="flex items-start justify-between gap-3">
              <BrandLogo variant="white-on-blue" height={24} />
              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="7" />
                  <path d="M10 6v4l2.6 1.8" />
                </svg>
                Not funded yet
              </span>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[14px] text-[#C3C6F5]">
                  {cardType === "standard" ? "Tap-to-Pay Card" : "Online Card"}
                </span>
                <span className="font-heading text-[19px] font-semibold tracking-[0.02em] tabular-nums">
                  •••• ••••
                </span>
                <span className="text-[15px]">@{previewHandle}</span>
              </div>
              <span className="font-heading text-[15px] font-semibold">
                Mastercard
              </span>
            </div>
          </div>
        </div>

        <div className="w-full max-w-[420px] break-all rounded-[12px] border border-[#E3E4EA] bg-[#FFFFFF] px-[18px] py-4 text-[16px]">
          <span className="text-[#5B5D6B]">spend-port.vercel.app/pay/</span>
          <strong className="font-semibold text-[#0A0A0A]">
            {previewHandle}
          </strong>
        </div>
      </aside>
    </div>
  );
}
