"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TopNav } from "@/components/TopNav";
import {
  VirtualCardDisplay,
  type CardRecord,
} from "@/components/VirtualCardDisplay";
import { PayLinkShareCard } from "@/components/PayLinkShareCard";
import { CrossChainPaySheet } from "@/components/CrossChainPaySheet";
import { SandboxControlBar } from "@/components/SandboxControlBar";
import {
  ActivityFeed,
  type ActivityItem,
  type FundingOrderItem,
} from "@/components/ActivityFeed";
import {
  WebhookInspectorDrawer,
  type WebhookEventItem,
} from "@/components/WebhookInspectorDrawer";
import { JudgeWalkthroughBanner } from "@/components/JudgeWalkthroughBanner";

interface DashboardClientProps {
  userId: string;
  username: string;
  initialCard: CardRecord;
  initialTransactions: ActivityItem[];
  initialOrders: FundingOrderItem[];
  initialWebhooks: WebhookEventItem[];
}

export function DashboardClient({
  userId,
  username,
  initialCard,
  initialTransactions,
  initialOrders,
  initialWebhooks,
}: DashboardClientProps) {
  const router = useRouter();
  const [card, setCard] = useState<CardRecord>(initialCard);
  const [transactions, setTransactions] =
    useState<ActivityItem[]>(initialTransactions);
  const [orders, setOrders] = useState<FundingOrderItem[]>(initialOrders);
  const [webhooks, setWebhooks] = useState<WebhookEventItem[]>(initialWebhooks);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fundModalOpen, setFundModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refreshData = useCallback(async () => {
    setRefreshing(true);
    try {
      const supabase = createClient();

      if (card.id) {
        await fetch(`/api/cards/${card.id}`, { cache: "no-store" }).catch(
          () => null
        );
      }

      const [cardRes, txRes, orderRes, whRes] = await Promise.all([
        supabase
          .from("cards")
          .select("*")
          .eq("id", card.id)
          .maybeSingle(),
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
          .eq("recipient_user_id", userId)
          .order("created_at", { ascending: false })
          .limit(25),
        supabase
          .from("webhook_events")
          .select("*")
          .order("received_at", { ascending: false })
          .limit(50),
      ]);

      if (cardRes.data) setCard(cardRes.data as CardRecord);
      if (txRes.data) setTransactions(txRes.data as ActivityItem[]);
      if (orderRes.data) setOrders(orderRes.data as FundingOrderItem[]);
      if (whRes.data) setWebhooks(whRes.data as WebhookEventItem[]);
    } finally {
      setRefreshing(false);
    }
  }, [card.id, userId]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`dashboard-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cards",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void refreshData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "card_transactions",
          filter: `card_id=eq.${card.id}`,
        },
        () => {
          void refreshData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "funding_orders",
          filter: `recipient_user_id=eq.${userId}`,
        },
        () => {
          void refreshData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "webhook_events",
        },
        () => {
          void refreshData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, card.id, refreshData]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  }

  const latestOtp = webhooks.find((w) => w.event_type === "card.otp");
  const otpCode =
    latestOtp?.payload &&
    typeof latestOtp.payload === "object" &&
    "data" in latestOtp.payload &&
    latestOtp.payload.data &&
    typeof latestOtp.payload.data === "object" &&
    "code" in latestOtp.payload.data
      ? String((latestOtp.payload.data as { code: unknown }).code)
      : null;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <TopNav
        username={username}
        webhookCount={webhooks.length}
        onOpenWebhooks={() => setDrawerOpen(true)}
        showSignOut
        onSignOut={handleSignOut}
      />

      <main className="mx-auto max-w-[1040px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-zinc-950">
              Card Dashboard
            </h1>
            <p className="text-sm text-zinc-500">
              Manage your Solana virtual Mastercard and inspect signed Vibed
              webhooks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFundModalOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Fund My Card</span>
            </button>

            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={refreshing}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <JudgeWalkthroughBanner
          username={username}
          hasCardIssued={Boolean(card.vibed_card_id)}
          isCardActive={card.status === "active"}
          hasTransactions={transactions.length > 0}
          webhookCount={webhooks.length}
          onOpenFundModal={() => setFundModalOpen(true)}
          onOpenWebhooks={() => setDrawerOpen(true)}
        />

        {otpCode ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            <span>Latest 3-D Secure / Verification Code (card.otp):</span>
            <span className="font-mono text-sm font-semibold tabular-nums">
              {otpCode}
            </span>
          </div>
        ) : null}

        <VirtualCardDisplay card={card} onCardSynced={refreshData} />

        <PayLinkShareCard username={username} />

        <SandboxControlBar card={card} onRefresh={refreshData} />

        <ActivityFeed
          transactions={transactions}
          fundingOrders={orders}
          cardType={card.card_type}
        />
      </main>

      {fundModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-zinc-950">
                  Fund My Card
                </h2>
                <p className="text-xs text-zinc-500">
                  Choose Instant Sandbox or Real On-Chain Testnet (CCTP V2).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFundModalOpen(false)}
                aria-label="Close funding modal"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <CrossChainPaySheet
              recipientUsername={username}
              cardType={card.card_type}
              hasActiveCard={Boolean(card.vibed_card_id)}
              cardId={card.id}
              onSuccess={() => {
                void refreshData();
              }}
              onDone={() => setFundModalOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <WebhookInspectorDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        events={webhooks}
      />
    </div>
  );
}
