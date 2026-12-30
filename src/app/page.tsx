import { TopNav } from "@/components/TopNav";
import {
  LandingCtaButtons,
  LandingMetricsPill,
  LandingQuoteWidget,
} from "@/components/LandingInteractive";

const SUPPORTED_NETWORKS = [
  { chain: "Tron", token: "USDT" },
  { chain: "Base", token: "USDC" },
  { chain: "Arbitrum", token: "USDC" },
  { chain: "Polygon", token: "USDC" },
  { chain: "Solana", token: "USDC · SOL · BONK" },
  { chain: "Base Sepolia", token: "USDC (CCTP V2 Testnet)" },
];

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
              Get paid from major crypto chains. Spend on a Solana virtual card.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-600">
              Receive Tron USDT, Base/Arbitrum/Polygon USDC, or Solana tokens.
              Everything settles to Solana USDC and loads onto one persistent
              virtual USD Mastercard—no Solana wallet or SOL gas required.
            </p>

            {/* Explicit Supported Networks */}
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Supported Funding Networks
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_NETWORKS.map((net) => (
                  <span
                    key={net.chain}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-700"
                  >
                    <span className="font-medium text-zinc-950">
                      {net.chain}
                    </span>
                    <span className="text-zinc-400">•</span>
                    <span>{net.token}</span>
                  </span>
                ))}
              </div>
            </div>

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
                Clients or your own wallets pay from Tron, Base, Arbitrum,
                Polygon, or Solana—settling to Solana USDC via LI.FI or Circle
                CCTP V2.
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
                How Fees Work (Simple Breakdown)
              </h2>
              <p className="text-xs text-zinc-500">
                You pay for the virtual card once. After that, you only pay the
                load fee and any network bridge fee.
              </p>
            </div>
            <span className="inline-flex w-fit rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700">
              $0 repeat issuance fee
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs font-medium text-zinc-700">
                1. Card Creation (One-Time)
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-zinc-950">
                $10.05 <span className="text-xs font-normal text-zinc-500">Online</span>
              </div>
              <div className="font-mono text-lg font-semibold tabular-nums text-zinc-950">
                $20.10 <span className="text-xs font-normal text-zinc-500">Tap-to-Pay</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
                Charged only on your very first $10+ deposit to issue your card.
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs font-medium text-zinc-700">
                2. Card Load Fee (Per Deposit)
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-zinc-950">
                3.8% + $0.10{" "}
                <span className="text-xs font-normal text-zinc-500">Online</span>
              </div>
              <div className="font-mono text-lg font-semibold tabular-nums text-zinc-950">
                3.0%{" "}
                <span className="text-xs font-normal text-zinc-500">Tap-to-Pay</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
                Added on top so the full USD amount lands on your card balance.
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs font-medium text-zinc-700">
                3. Cross-Chain Bridge Fee
              </div>
              <div className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-zinc-950">
                Live Quote
              </div>
              <div className="font-mono text-xs text-zinc-500">
                $0.00 on Solana &amp; CCTP V2
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
                Shown upfront before you pay. Repeat top-ups start at $9.00.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5 text-xs leading-relaxed text-zinc-600">
            <span className="font-medium text-zinc-900">Worked example: </span>
            Loading <span className="font-mono tabular-nums">$100.00</span> onto
            a new Online card costs{" "}
            <span className="font-mono tabular-nums">$10.05</span> (one-time
            card) + <span className="font-mono tabular-nums">$3.90</span> (load
            fee) = <span className="font-mono tabular-nums">$113.95</span>{" "}
            total, and your card receives the full{" "}
            <span className="font-mono font-medium tabular-nums text-zinc-950">
              $100.00
            </span>
            . Your next <span className="font-mono tabular-nums">$100.00</span>{" "}
            reload costs only{" "}
            <span className="font-mono tabular-nums">$103.90</span>.
          </div>
        </section>
      </main>
    </div>
  );
}
