import Link from "next/link";
import { BrandLogo } from "@/components/ui/Primitives";
import {
  DemoActionButton,
  LandingHeroCtas,
  LandingMetricsLine,
  LandingQuoteWidget,
} from "@/components/LandingInteractive";
import { FooterWatermark } from "@/components/FooterWatermark";
import { calculatePaymentFees, CARD_FEES, formatUsd } from "@/lib/fees";

export default function HomePage() {
  const firstOnline = calculatePaymentFees({
    amountUsd: 100,
    cardType: "online",
    isFirstPayment: true,
  });
  const laterOnline = calculatePaymentFees({
    amountUsd: 100,
    cardType: "online",
    isFirstPayment: false,
  });

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0A]">
      {/* Section 1: Full-Bleed Dark Hero (#0A0A0A) */}
      <section className="overflow-hidden bg-[#0A0A0A] text-[#F9F9F9]">
        <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-6 pb-3 pt-5 sm:px-12">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="SpendPort home"
              className="inline-flex min-h-[44px] items-center"
            >
              <BrandLogo variant="on-dark" height={26} />
            </Link>
            <span className="inline-flex h-[24px] items-center rounded-[6px] border border-[#4A4B57] px-2 text-[13px] leading-none text-[#C9CAD6] sm:h-[26px] sm:text-[14px]">
              Sandbox
            </span>
          </div>

          <nav className="flex items-center gap-2">
            <a
              href="#fees"
              className="hidden min-h-[44px] items-center rounded-[10px] px-3.5 text-[15px] font-medium text-[#F9F9F9] no-underline hover:bg-[#26262E] sm:inline-flex"
            >
              Fees
            </a>
            <Link
              href="/auth"
              className="sp-btn-dark inline-flex min-h-[44px] items-center px-4 text-[15px] no-underline"
            >
              Sign in
            </Link>
          </nav>
        </header>

        <div className="mx-auto flex max-w-[1240px] flex-col gap-12 px-6 pb-16 pt-10 sm:px-12 lg:flex-row lg:items-center lg:justify-between lg:pb-0 lg:pt-4">
          <div className="flex max-w-[620px] flex-1 flex-col gap-6 lg:gap-7 lg:pb-24">
            <h1 className="font-heading text-[38px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#F9F9F9] sm:text-[54px] lg:text-[68px] lg:leading-[1.05]">
              Get paid from major chains.
              <br />
              Spend it on one card.
            </h1>

            <div className="pt-1">
              <LandingHeroCtas />
            </div>
          </div>

          {/* Mobile: clean un-overlapped calculator; Desktop: arch image + floating calculator */}
          <div className="relative w-full max-w-[560px] flex-1 lg:min-h-[720px]">
            <div className="hidden overflow-hidden rounded-t-[220px] lg:absolute lg:bottom-0 lg:right-0 lg:block lg:h-[700px] lg:w-[440px]">
              <img
                src="/images/arch-doorway-tall.jpg"
                alt=""
                className="h-full w-full object-cover object-[50%_40%]"
              />
            </div>

            <div className="relative z-10 w-full lg:absolute lg:bottom-12 lg:left-0 lg:w-[412px]">
              <LandingQuoteWidget />
            </div>
          </div>
        </div>
      </section>

      <main>
        {/* Section 2: Full-Bleed Pure White (#FFFFFF) — 3 Steps + 3D Metallic Coins */}
        <section id="how-it-works" className="bg-[#FFFFFF] py-20 sm:py-32">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-12 px-6 sm:px-12">
            <div className="flex max-w-[560px] flex-col gap-3">
              <h2 className="font-heading text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A0A0A] sm:text-[44px]">
                One link in, one card out
              </h2>
              <p className="text-[17px] leading-[1.55] text-[#5B5D6B]">
                No bridges to explain. No repeat card fees.
              </p>
            </div>

            <ol className="m-0 grid list-none grid-cols-1 gap-10 p-0 md:grid-cols-3 md:gap-8">
              <li className="flex flex-col gap-5">
                <div className="flex h-[220px] items-center justify-center overflow-hidden rounded-[16px] bg-[#F1F1F5] p-6">
                  <div className="flex w-full max-w-[290px] items-center justify-between rounded-[12px] border border-[#E3E4EA] bg-[#FFFFFF] px-4 py-4 text-[15px] shadow-[0_6px_20px_rgba(10,10,20,0.06)]">
                    <span>
                      <span className="text-[#5B5D6B]">…app/pay/</span>
                      <strong className="font-semibold text-[#0A0A0A]">
                        topsy
                      </strong>
                    </span>
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#343BD6"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
                      <path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" />
                    </svg>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-heading text-[20px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
                    Share your pay link
                  </h3>
                  <p className="text-[16px] leading-[1.55] text-[#5B5D6B]">
                    It never changes. Put it on an invoice, in a bio or in a
                    chat.
                  </p>
                </div>
              </li>

              <li className="flex flex-col gap-5">
                <div className="relative flex h-[220px] items-center justify-center overflow-hidden rounded-[16px] bg-[#F1F1F5]">
                  <img
                    src="/images/chains-3d-coins.jpg"
                    alt="3D glossy coins for USDC, Tron, Solana, and Base"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-heading text-[20px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
                    They pay how they like
                  </h3>
                  <p className="text-[16px] leading-[1.55] text-[#5B5D6B]">
                    Clients pick Tron, Base, Arbitrum, Polygon or Solana—no
                    account and no new wallet.
                  </p>
                </div>
              </li>

              <li className="flex flex-col gap-5">
                <div className="flex h-[220px] items-center justify-center overflow-hidden rounded-[16px] bg-[#F1F1F5] p-6">
                  <div
                    className="relative isolate w-[250px] overflow-hidden rounded-[16px] bg-[#14163F] text-[#F9F9F9] shadow-[0_14px_32px_rgba(20,22,63,0.22)]"
                    style={{ aspectRatio: "1.586 / 1" }}
                  >
                    <img
                      src="/images/card-line-pattern.jpg"
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover opacity-[0.42] mix-blend-screen"
                    />
                    <div className="absolute inset-0 flex flex-col justify-between p-[7%_7.5%]">
                      <div className="flex items-start justify-between">
                        <BrandLogo variant="white-on-blue" height={18} />
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold">
                          <svg
                            width="14"
                            height="14"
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
                          Active
                        </span>
                      </div>
                      <div className="flex items-end justify-between">
                        <div className="flex flex-col">
                          <span className="text-[12px] text-[#C3C6F5]">
                            Online Card
                          </span>
                          <span className="font-heading text-[16px] font-semibold tabular-nums">
                            •••• 4821
                          </span>
                        </div>
                        <span className="font-heading text-[13px] font-semibold">
                          Mastercard
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-heading text-[20px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
                    You spend it
                  </h3>
                  <p className="text-[16px] leading-[1.55] text-[#5B5D6B]">
                    Every payment tops up the same card, so you create it once.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* Section 3: Full-Bleed Quiet Cool Gray (#F1F1F5) — Fee Breakdown */}
        <section id="fees" className="bg-[#F1F1F5] py-20 sm:py-32">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-10 px-6 sm:px-12 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col gap-6 lg:col-span-5">
              <div className="flex flex-col gap-4">
                <h2 className="font-heading text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A0A0A] sm:text-[44px]">
                  Pay for the card once
                </h2>
                <p className="text-[17px] leading-[1.55] text-[#5B5D6B]">
                  Your first payment includes the one-time card fee. After that,
                  you only pay the load fee, so the full USD amount lands on
                  your card every time.
                </p>
              </div>

              <div className="overflow-hidden rounded-[14px] border border-[#D8DCFF] shadow-[0_12px_30px_rgba(75,83,255,0.10)]">
                <img
                  src="/images/round-arches-light.jpg"
                  alt=""
                  className="h-[180px] w-full object-cover object-center sm:h-[200px]"
                />
              </div>
            </div>

            <div
              className="rounded-[18px] border border-[#E3E4EA] p-6 shadow-[0_14px_40px_rgba(20,22,63,0.06)] sm:p-8 lg:col-span-7"
              style={{
                background:
                  "linear-gradient(148deg, #FFFFFF 52%, #ECEDFF 52.2%)",
              }}
            >
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-heading text-[18px] font-semibold text-[#0A0A0A]">
                    Example: load $100.00 onto Online Card
                  </span>
                  <span className="text-[13px] font-medium text-[#5B5D6B]">
                    Online Card
                  </span>
                </div>

                {/* Two comparison cards side by side */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* First Payment */}
                  <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#E3E4EA] bg-[#F7F8FC] p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-semibold text-[#0A0A0A]">
                        First payment
                      </span>
                      <span className="text-[12px] font-medium text-[#5B5D6B]">
                        Creates card
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 text-[14px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#5B5D6B]">Card creation</span>
                        <span className="font-semibold tabular-nums text-[#0A0A0A]">
                          {formatUsd(firstOnline.cardIssueFeeUsd)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#5B5D6B]">
                          Load ({CARD_FEES.online.loadRateLabel})
                        </span>
                        <span className="font-semibold tabular-nums text-[#0A0A0A]">
                          {formatUsd(firstOnline.loadFeeUsd)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-[#E3E4EA] pt-3">
                      <span className="text-[13px] font-medium text-[#5B5D6B]">
                        Total sent
                      </span>
                      <span className="font-heading text-[22px] font-semibold tabular-nums text-[#0A0A0A]">
                        {formatUsd(firstOnline.totalPayUsd)}
                      </span>
                    </div>
                  </div>

                  {/* Every Reload After */}
                  <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#C9CEFA] border-t-2 border-t-[#4B53FF] bg-[#F4F5FF] p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-semibold text-[#14163F]">
                        Every reload after
                      </span>
                      <span className="text-[12px] font-semibold text-[#343BD6]">
                        Save $10.05
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 text-[14px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#3C3E4A]">Card creation</span>
                        <span className="font-semibold tabular-nums text-[#343BD6]">
                          $0.00
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#3C3E4A]">
                          Load ({CARD_FEES.online.loadRateLabel})
                        </span>
                        <span className="font-semibold tabular-nums text-[#14163F]">
                          {formatUsd(laterOnline.loadFeeUsd)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-[#D8DCFF] pt-3">
                      <span className="text-[13px] font-medium text-[#343BD6]">
                        Total sent
                      </span>
                      <span className="font-heading text-[22px] font-semibold tabular-nums text-[#14163F]">
                        {formatUsd(laterOnline.totalPayUsd)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Midnight Settlement Bar with signature contour-corners texture */}
                <div className="relative isolate overflow-hidden rounded-[12px] bg-[#14163F] px-5 py-4 text-[#FFFFFF]">
                  <img
                    src="/images/contour-corners.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65 mix-blend-screen"
                  />
                  <div className="relative flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="text-[15px] font-semibold leading-tight">
                        Lands on your card
                      </span>
                      <span className="text-[13px] text-[#C3C6F5]">
                        Same full balance on first payment &amp; every reload
                      </span>
                    </div>
                    <span className="font-heading text-[26px] font-semibold leading-none tabular-nums text-[#FFFFFF]">
                      $100.00
                    </span>
                  </div>
                </div>

                <p className="text-[14px] leading-[1.5] text-[#5B5D6B]">
                  Online Card rates shown. Tap-to-Pay Card is $20.10 once with a
                  3.0% load fee. Minimum load is $10 first time, $9 after.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Full-Bleed Dark Contrast Band (#0A0A0A) — 3D Virtual Card Tiers */}
        <section className="bg-[#0A0A0A] py-20 text-[#F9F9F9] sm:py-32">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-12 px-6 sm:px-12">
            <div className="flex max-w-[540px] flex-col gap-3">
              <h2 className="font-heading text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#F9F9F9] sm:text-[44px]">
                Pick the card that fits
              </h2>
              <p className="text-[17px] leading-[1.55] text-[#A4A6B8]">
                Both settle in USD on Solana and reload from any supported
                network with zero repeat card fees.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {/* Online Card Tier with 3D-tilted Midnight Line-Pattern Card */}
              <div className="group flex flex-col gap-7 overflow-hidden rounded-[18px] border border-[#26262E] bg-[#111116] p-7 sm:p-9">
                <div
                  className="relative flex min-h-[220px] items-center justify-center rounded-[14px] px-4 py-7"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 45%, rgba(75,83,255,0.22), rgba(17,17,22,0.4) 70%)",
                  }}
                >
                  <div
                    className="relative isolate w-full max-w-[300px] overflow-hidden rounded-[16px] border border-white/15 bg-[#14163F] text-[#F9F9F9] shadow-[0_24px_48px_rgba(0,0,0,0.55)] transition-transform duration-300 will-change-transform [transform:perspective(900px)_rotateY(-10deg)_rotateX(6deg)_rotateZ(-2deg)] group-hover:[transform:perspective(900px)_rotateY(-2deg)_rotateX(2deg)_rotateZ(0deg)]"
                    style={{ aspectRatio: "1.586 / 1" }}
                  >
                    <img
                      src="/images/card-line-pattern.jpg"
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover opacity-[0.45] mix-blend-screen"
                    />
                    <div className="absolute inset-0 flex flex-col justify-between p-[8%_8.5%]">
                      <div className="flex items-start justify-between">
                        <BrandLogo variant="white-on-blue" height={20} />
                        <span className="text-[11px] font-semibold tracking-wider text-[#C3C6F5]">
                          VIRTUAL
                        </span>
                      </div>
                      <div className="flex items-end justify-between">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[12px] text-[#C3C6F5]">
                            Online Card
                          </span>
                          <span className="font-heading text-[18px] font-semibold tracking-[0.06em] tabular-nums">
                            •••• 4821
                          </span>
                        </div>
                        <span className="font-heading text-[14px] font-semibold text-[#F9F9F9]">
                          Mastercard
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-heading text-[24px] font-semibold tracking-[-0.015em] text-[#F9F9F9]">
                      Online Card
                    </h3>
                    <span className="font-heading text-[22px] font-semibold tabular-nums text-[#F9F9F9]">
                      $10.05
                    </span>
                  </div>
                  <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[16px] text-[#C9CAD6]">
                    {[
                      "Subscriptions, software and online shops",
                      "Needs only your email",
                      "Ready after your first payment",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="#8E94FF"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="mt-0.5 shrink-0"
                        >
                          <path d="M4.5 10.5l3.7 3.7 7.3-8" />
                        </svg>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Tap-to-Pay Card Tier with 3D-tilted Mirror-Stairs Architectural Card */}
              <div className="group flex flex-col gap-7 overflow-hidden rounded-[18px] border border-[#26262E] bg-[#111116] p-7 sm:p-9">
                <div
                  className="relative flex min-h-[220px] items-center justify-center rounded-[14px] px-4 py-7"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 45%, rgba(169,174,255,0.22), rgba(17,17,22,0.4) 70%)",
                  }}
                >
                  <div
                    className="relative isolate w-full max-w-[300px] overflow-hidden rounded-[16px] border border-white/20 bg-[#1B1D36] text-[#F9F9F9] shadow-[0_24px_48px_rgba(0,0,0,0.55)] transition-transform duration-300 will-change-transform [transform:perspective(900px)_rotateY(10deg)_rotateX(6deg)_rotateZ(2deg)] group-hover:[transform:perspective(900px)_rotateY(2deg)_rotateX(2deg)_rotateZ(0deg)]"
                    style={{ aspectRatio: "1.586 / 1" }}
                  >
                    <img
                      src="/images/mirror-stairs.jpg"
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover object-center opacity-75"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-tr from-[#0B0C1E]/90 via-[#14163F]/55 to-[#4B53FF]/25"
                    />
                    <div className="absolute inset-0 flex flex-col justify-between p-[8%_8.5%]">
                      <div className="flex items-start justify-between">
                        <BrandLogo variant="white-on-blue" height={20} />
                        {/* Contactless tap-to-pay waves icon */}
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-white/90">
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <path d="M6.5 13.5a5 5 0 0 1 0-7" />
                            <path d="M10 15.5a8 8 0 0 1 0-11" />
                            <path d="M13.5 17a10.5 10.5 0 0 1 0-14" />
                          </svg>
                          TAP
                        </span>
                      </div>
                      <div className="flex items-end justify-between">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[12px] text-[#E4E6FF]">
                            Tap-to-Pay Card
                          </span>
                          <span className="font-heading text-[18px] font-semibold tracking-[0.06em] tabular-nums">
                            •••• 9042
                          </span>
                        </div>
                        <span className="font-heading text-[14px] font-semibold text-[#F9F9F9]">
                          Mastercard
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-heading text-[24px] font-semibold tracking-[-0.015em] text-[#F9F9F9]">
                      Tap-to-Pay Card
                    </h3>
                    <span className="font-heading text-[22px] font-semibold tabular-nums text-[#F9F9F9]">
                      $20.10
                    </span>
                  </div>
                  <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[16px] text-[#C9CAD6]">
                    {[
                      "Everything the Online Card does",
                      "Works with Apple Pay and Google Pay",
                      "Needs a mobile number",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="#8E94FF"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="mt-0.5 shrink-0"
                        >
                          <path d="M4.5 10.5l3.7 3.7 7.3-8" />
                        </svg>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Full-Bleed Soft Canvas (#F9F9F9) — Try It Before You Trust It */}
        <section className="bg-[#F9F9F9] py-20 sm:py-28">
          <div className="mx-auto max-w-[1240px] px-6 sm:px-12">
            <div className="grid grid-cols-1 overflow-hidden rounded-[24px] bg-[#14163F] text-[#F9F9F9] lg:grid-cols-2">
              <div className="flex flex-col justify-center gap-5 p-8 sm:p-16">
                <h2 className="font-heading text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] sm:text-[44px]">
                  Try it before you trust it
                </h2>
                <p className="text-[17px] leading-[1.55] text-[#C3C6F5]">
                  The demo opens on a funded card. Send a test payment, make a
                  purchase and read the signed webhook behind each one.
                </p>
                <div className="pt-1">
                  <DemoActionButton
                    variant="light"
                    label="Try the demo, no sign-up"
                  />
                </div>
                <LandingMetricsLine />
              </div>

              <div className="relative min-h-[260px] lg:min-h-[440px]">
                <img
                  src="/images/open-door-stairs.jpg"
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover object-[56%_50%]"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Section 6: Full-Bleed White Footer (#FFFFFF) with Tilted Repeating Arch Watermark */}
      <FooterWatermark />
    </div>
  );
}
