import { TopNav } from "@/components/TopNav";
import {
  LandingCtaButtons,
  LandingMetricsPill,
  LandingQuoteWidget,
} from "@/components/LandingInteractive";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <TopNav />

      <main className="mx-auto max-w-[1040px] px-4 py-12 sm:px-6 sm:py-16">
        {/* Above the Fold */}
        <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <LandingMetricsPill />

            <h1 className="text-[32px] font-semibold leading-[1.12] tracking-[-0.02em] text-zinc-950 sm:text-[40px]">
              Get paid from any chain. Spend on a Solana virtual card.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-600">
              Send Tron USDT or EVM USDC. Settles to Solana USDC and loads onto
              one persistent virtual USD Mastercard—no Solana wallet or SOL gas
              required.
            </p>

            <LandingCtaButtons />
          </div>

          <div className="lg:col-span-5">
            <LandingQuoteWidget />
          </div>
        </section>

        {/* How SpendPort Works */}
        <section className="mt-16 border-t border-zinc-200 pt-12">
          <h2 className="text-base font-medium text-zinc-900">
            How SpendPort Works
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="font-mono text-xs text-zinc-400">01</div>
              <h3 className="mt-2 text-sm font-medium text-zinc-950">
                Create one persistent card
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                Claim your `@username` and pick an Online card (email only) or
                Tap-to-Pay card (Apple Pay / Google Pay).
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="font-mono text-xs text-zinc-400">02</div>
              <h3 className="mt-2 text-sm font-medium text-zinc-950">
                Share `/pay/[username]`
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                Clients or your own wallets fund from Tron USDT, Base, Arbitrum,
                or Polygon USDC—settling to Solana USDC via LI.FI or Circle CCTP
                V2.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="font-mono text-xs text-zinc-400">03</div>
              <h3 className="mt-2 text-sm font-medium text-zinc-950">
                Spend &amp; reload with $0 re-issue fee
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                Every future payment reloads the exact same virtual Mastercard
                with zero repeat issuance cost.
              </p>
            </div>
          </div>
        </section>

        {/* Transparent Fee Breakdown */}
        <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-medium text-zinc-900">
                Transparent Fee Breakdown
              </h2>
              <p className="text-xs text-zinc-500">
                Pay once for your virtual card. Every subsequent load from any
                chain carries $0 repeat issuance fee.
              </p>
            </div>
            <span className="inline-flex w-fit rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700">
              $0 repeat issuance fee
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs text-zinc-500">Online Card Issuance</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-950">
                $10.05
              </div>
              <div className="mt-1 font-mono text-[11px] text-zinc-500">
                One-time • $10 min first load
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs text-zinc-500">
                Tap-to-Pay Card Issuance
              </div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-950">
                $20.10
              </div>
              <div className="mt-1 font-mono text-[11px] text-zinc-500">
                One-time • Apple &amp; Google Pay
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs text-zinc-500">Repeat Top-Ups</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-950">
                $0.00 issuance
              </div>
              <div className="mt-1 font-mono text-[11px] text-zinc-500">
                $9 min reload • 3%–3.8% Vibed load fee
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
