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

            <p className="max-w-[520px] text-[17px] leading-[1.55] text-[#C9CAD6] sm:text-[20px]">
              Share one link. Clients pay in USDT or USDC from Tron, Base,
              Arbitrum, Polygon, or Solana, and it lands on your virtual USD
              Mastercard. No Solana wallet needed.
            </p>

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

        {/* Section 3: Full-Bleed Quiet Cool Gray (#F1F1F5) — Transparent Fees */}
        <section id="fees" className="bg-[#F1F1F5] py-20 sm:py-32">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-10 px-6 sm:px-12 lg:grid-cols-2 lg:gap-[72px]">
            <div className="flex max-w-[460px] flex-col gap-4">
              <h2 className="font-heading text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#0A0A0A] sm:text-[44px]">
                Pay for the card once
              </h2>
              <p className="text-[17px] leading-[1.55] text-[#5B5D6B]">
                Your first payment includes the one-time card fee. After that,
                you only pay the load fee, so the full USD amount lands on your
                card every time.
              </p>
            </div>

            <div className="flex flex-col gap-4 rounded-[16px] border border-[#E3E4EA] bg-[#FFFFFF] p-6 sm:p-8">
              <table className="w-full border-separate border-spacing-0 text-[16px]">
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="w-[46%] border-b border-[#0A0A0A] pb-3 text-left text-[15px] font-semibold"
                    >
                      To load $100.00
                    </th>
                    <th
                      scope="col"
                      className="w-[27%] border-b border-[#0A0A0A] pb-3 text-right text-[15px] font-semibold"
                    >
                      First
                    </th>
                    <th
                      scope="col"
                      className="w-[27%] border-b border-[#0A0A0A] pb-3 text-right text-[15px] font-semibold"
                    >
                      After
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th
                      scope="row"
                      className="border-b border-[#E3E4EA] py-3.5 text-left font-normal"
                    >
                      Card creation
                    </th>
                    <td className="border-b border-[#E3E4EA] py-3.5 text-right tabular-nums">
                      {formatUsd(firstOnline.cardIssueFeeUsd)}
                    </td>
                    <td className="border-b border-[#E3E4EA] py-3.5 text-right tabular-nums">
                      $0.00
                    </td>
                  </tr>
                  <tr>
                    <th
                      scope="row"
                      className="border-b border-[#E3E4EA] py-3.5 text-left font-normal"
                    >
                      Load fee ({CARD_FEES.online.loadRateLabel})
                    </th>
                    <td className="border-b border-[#E3E4EA] py-3.5 text-right tabular-nums">
                      {formatUsd(firstOnline.loadFeeUsd)}
                    </td>
                    <td className="border-b border-[#E3E4EA] py-3.5 text-right tabular-nums">
                      {formatUsd(laterOnline.loadFeeUsd)}
                    </td>
                  </tr>
                  <tr>
                    <th
                      scope="row"
                      className="border-b border-[#E3E4EA] py-3.5 text-left font-normal"
                    >
                      Lands on your card
                    </th>
                    <td className="border-b border-[#E3E4EA] py-3.5 text-right tabular-nums">
                      $100.00
                    </td>
                    <td className="border-b border-[#E3E4EA] py-3.5 text-right tabular-nums">
                      $100.00
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="pt-4 text-left font-semibold">
                      Total sent
                    </th>
                    <td className="pt-4 text-right font-semibold tabular-nums">
                      {formatUsd(firstOnline.totalPayUsd)}
                    </td>
                    <td className="pt-4 text-right font-semibold tabular-nums">
                      {formatUsd(laterOnline.totalPayUsd)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[14px] leading-[1.5] text-[#5B5D6B]">
                Online Card rates shown. Tap-to-Pay Card is $20.10 once with a
                3.0% load fee. Minimum load is $10 first time, $9 after.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Full-Bleed Dark Contrast Band (#0A0A0A) — Card Tiers */}
        <section className="bg-[#0A0A0A] py-20 text-[#F9F9F9] sm:py-32">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-10 px-6 sm:px-12">
            <h2 className="font-heading text-[32px] font-semibold leading-[1.08] tracking-[-0.028em] text-[#F9F9F9] sm:text-[44px]">
              Pick the card that fits
            </h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-5 rounded-[16px] border border-[#26262E] bg-[#111116] p-7 sm:p-9">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#A9AEFF"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="10" cy="10" r="7" />
                      <path d="M3 10h14M10 3c2.2 2 3.2 4.4 3.2 7s-1 5-3.2 7c-2.2-2-3.2-4.4-3.2-7s1-5 3.2-7z" />
                    </svg>
                    <h3 className="font-heading text-[22px] font-semibold tracking-[-0.015em] text-[#F9F9F9]">
                      Online Card
                    </h3>
                  </span>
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
                        stroke="#A9AEFF"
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

              <div className="flex flex-col gap-5 rounded-[16px] border border-[#26262E] bg-[#111116] p-7 sm:p-9">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#A9AEFF"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="5.5" y="2.8" width="9" height="14.4" rx="2" />
                      <path d="M9 14.6h2" />
                    </svg>
                    <h3 className="font-heading text-[22px] font-semibold tracking-[-0.015em] text-[#F9F9F9]">
                      Tap-to-Pay Card
                    </h3>
                  </span>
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
                        stroke="#A9AEFF"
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
