import { Suspense } from "react";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { TopNav } from "@/components/TopNav";
import { CrossChainPaySheet } from "@/components/CrossChainPaySheet";
import { usernameSchema } from "@/lib/validators";

// Section 10.4: Public /pay/[username] loader returns ONLY { username, card_type, has_active_card }
async function PublicPayLoader({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) {
    notFound();
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username")
    .eq("username", parsed.data)
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  const { data: card } = await admin
    .from("cards")
    .select("card_type, vibed_card_id")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const cardType = (card?.card_type as "online" | "standard") ?? "online";
  const hasActiveCard = Boolean(card?.vibed_card_id);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7">
      <div className="mb-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-zinc-500">
            Pay to @{profile.username}
          </span>
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600">
            {cardType === "standard" ? "Tap-to-Pay" : "Online"} Card
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-zinc-950">
          Fund @{profile.username}&apos;s card
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Send Tron USDT or EVM USDC. Settles to Solana USDC and loads directly
          onto their virtual Mastercard.
        </p>
      </div>

      <CrossChainPaySheet
        recipientUsername={profile.username}
        cardType={cardType}
        hasActiveCard={hasActiveCard}
      />
    </div>
  );
}

export default function PublicPayPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <TopNav />
      <main className="mx-auto max-w-[460px] px-4 py-10">
        <Suspense
          fallback={
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
              Loading checkout…
            </div>
          }
        >
          <PublicPayLoader params={params} />
        </Suspense>
      </main>
    </div>
  );
}
