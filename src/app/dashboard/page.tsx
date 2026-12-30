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

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFAFA] p-8 text-sm text-zinc-500">
          Loading dashboard…
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
