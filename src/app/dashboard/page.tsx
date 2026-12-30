import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardClient } from "./DashboardClient";
import type { CardRecord } from "@/components/VirtualCardDisplay";
import type {
  ActivityItem,
  FundingOrderItem,
} from "@/components/ActivityFeed";
import type { WebhookEventItem } from "@/components/WebhookInspectorDrawer";

async function DashboardLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.username) {
    redirect("/onboarding");
  }

  const { data: card } = await supabase
    .from("cards")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!card) {
    redirect("/onboarding");
  }

  const [txRes, orderRes, whRes] = await Promise.all([
    supabase
      .from("card_transactions")
      .select("*")
      .eq("card_id", card.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("funding_orders")
      .select(
        "id, mode, source_chain, source_token, amount_usd, quote_payload, vibed_payment_id, source_tx_hash, solana_tx_hash, status, created_at"
      )
      .eq("recipient_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("webhook_events")
      .select("*")
      .order("received_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <DashboardClient
      userId={user.id}
      username={profile.username}
      initialCard={card as CardRecord}
      initialTransactions={(txRes.data ?? []) as ActivityItem[]}
      initialOrders={(orderRes.data ?? []) as FundingOrderItem[]}
      initialWebhooks={(whRes.data ?? []) as WebhookEventItem[]}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="h-[68px] border-b border-[#E3E4EA] bg-[#FFFFFF]" />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 py-7 sm:px-10">
        <div className="h-14 w-full rounded-[14px] bg-[#E6E7EE]" />
        <div className="flex flex-wrap gap-10">
          <div className="flex flex-[1_1_440px] flex-col gap-6">
            <div className="h-16 w-56 rounded-[12px] bg-[#E6E7EE]" />
            <div className="h-36 w-full rounded-[14px] bg-[#E6E7EE]" />
          </div>
          <div
            className="w-full flex-[0_1_420px] rounded-[16px] bg-[#DADBE6]"
            style={{ aspectRatio: "1.586 / 1" }}
          />
        </div>
        <div className="h-64 w-full rounded-[14px] bg-[#E6E7EE]" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardLoader />
    </Suspense>
  );
}
