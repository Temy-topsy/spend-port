"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { calculatePaymentFees, formatUsd } from "@/lib/fees";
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
  const [hasSeenWebhooks, setHasSeenWebhooks] = useState(false);
  const [fundModalOpen, setFundModalOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletData, setWalletData] = useState<{
    status?: string;
    wallet_link?: string;
    error?: string;
  } | null>(null);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);

  const refreshData = useCallback(async () => {
    const supabase = createClient();

    if (card.id) {
      await fetch(`/api/cards/${card.id}`, { cache: "no-store" }).catch(
        () => null
      );
    }

    const [cardRes, txRes, orderRes, whRes] = await Promise.all([
      supabase.from("cards").select("*").eq("id", card.id).maybeSingle(),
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
        () => void refreshData()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "card_transactions",
          filter: `card_id=eq.${card.id}`,
        },
        () => void refreshData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "funding_orders",
          filter: `recipient_user_id=eq.${userId}`,
        },
        () => void refreshData()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "webhook_events",
        },
        () => void refreshData()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, card.id, refreshData]);

  // Close open modals on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFundModalOpen(false);
        setOptionsOpen(false);
        setCloseConfirmOpen(false);
        setWalletModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth");
    router.refresh();
  }

  async function handleActivate() {
    setBusyAction("activate");
    setFeedback(null);
    try {
      const res = await fetch(`/api/cards/${card.id}/sandbox/activate`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: json?.error?.message ?? "Could not activate card.",
        });
      } else {
        setFeedback({ tone: "info", text: "Card is active and ready to spend." });
      }
      await refreshData();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFreezeToggle() {
    const action = card.status === "frozen" ? "unfreeze" : "freeze";
    setBusyAction("freeze");
    setFeedback(null);
    try {
      const res = await fetch(`/api/cards/${card.id}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: json?.error?.message ?? `Could not ${action} card.`,
        });
      }
      await refreshData();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCloseCardConfirmed() {
    setCloseConfirmOpen(false);
    setBusyAction("close");
    setFeedback(null);
    try {
      const res = await fetch(`/api/cards/${card.id}/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "close" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: json?.error?.message ?? "Could not close card.",
        });
      }
      await refreshData();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSimulateTx(
    amount_usd: number,
    merchant: string,
    outcome: "approved" | "declined"
  ) {
    setBusyAction(`tx-${outcome}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/cards/${card.id}/sandbox/simulate-tx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount_usd, merchant, outcome }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: json?.error?.message ?? "Test purchase failed.",
        });
      }
      await refreshData();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResetDemo() {
    setOptionsOpen(false);
    setBusyAction("reset");
    setFeedback(null);
    try {
      const res = await fetch("/api/sandbox/reset", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: json?.error?.message ?? "Could not reset demo.",
        });
      } else {
        setFeedback({ tone: "info", text: "Demo reset to clean state." });
      }
      await refreshData();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFetchWalletCode() {
    setOptionsOpen(false);
    setWalletModalOpen(true);
    setWalletLoading(true);
    setWalletData(null);
    try {
      const res = await fetch(`/api/cards/${card.id}/wallet-code`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setWalletData({
          error:
            json?.error?.message ??
            "Wallet provisioning is only available on active Tap-to-Pay cards.",
        });
        return;
      }
      setWalletData({ status: json.status, wallet_link: json.wallet_link });
    } catch {
      setWalletData({ error: "Could not reach the server." });
    } finally {
      setWalletLoading(false);
    }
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

  const isUnfunded = !card.vibed_card_id && card.status === "unfunded";
  const hasTestPurchase = transactions.some(
    (t) => t.type === "purchase" || t.type === "decline"
  );
  const sampleFirstFees = calculatePaymentFees({
    amountUsd: 100,
    cardType: card.card_type,
    isFirstPayment: true,
  });

  function openWebhooks() {
    setHasSeenWebhooks(true);
    setDrawerOpen(true);
  }

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0A0A0A]">
      <TopNav
        username={username}
        webhookCount={webhooks.length}
        onOpenWebhooks={openWebhooks}
        showSignOut
        onSignOut={handleSignOut}
      />

      {isUnfunded ? (
        /* Unfunded / Before First Payment State */
        <main className="mx-auto flex max-w-[540px] flex-col gap-6 px-5 pb-12 pt-6 sm:pt-10">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-[30px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
              Get your first payment
            </h1>
            <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
              Your card is created when money arrives. Send your link to a
              client, or add money yourself.
            </p>
          </div>

          <VirtualCardDisplay card={card} username={username} />

          <PayLinkShareCard username={username} />

          <button
            type="button"
            onClick={() => setFundModalOpen(true)}
            className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center gap-2 px-5 text-[16px]"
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
              <path d="M10 4v12M4 10h12" />
            </svg>
            <span>Add money to my card</span>
          </button>

          <div className="rounded-[12px] bg-[#ECEDFF] px-[18px] py-4 text-[15px] text-[#0A0A0A]">
            <strong className="font-semibold">
              First $100.00 load costs{" "}
              <span className="tabular-nums">
                {formatUsd(sampleFirstFees.totalPayUsd)}
              </span>
              .
            </strong>{" "}
            That covers the {formatUsd(sampleFirstFees.cardIssueFeeUsd)} card
            fee once, plus the {formatUsd(sampleFirstFees.loadFeeUsd)} load fee,
            so the full $100.00 lands on your card.
          </div>
        </main>
      ) : (
        /* Funded Dashboard Layout */
        <main className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 pb-20 pt-7 sm:gap-12 sm:px-10 sm:pt-10">
          <JudgeWalkthroughBanner
            hasCardFunded={Boolean(card.vibed_card_id)}
            hasTestPurchase={hasTestPurchase}
            hasSeenWebhooks={hasSeenWebhooks}
            onAddMoney={() => setFundModalOpen(true)}
            onMakeTestPurchase={() =>
              void handleSimulateTx(15, "Spotify", "approved")
            }
            onOpenWebhooks={openWebhooks}
            busyPurchase={busyAction === "tx-approved"}
          />

          {otpCode ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[#ECEDFF] px-5 py-3.5 text-[15px] text-[#0A0A0A]">
              <span>Latest verification code (3-D Secure)</span>
              <span className="font-heading text-[20px] font-semibold tracking-[0.06em] tabular-nums text-[#343BD6]">
                {otpCode}
              </span>
            </div>
          ) : null}

          {/* Top Row: Balance + Pay Link (left) & Virtual Card (right) */}
          <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-8">
            <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-7 sm:gap-8">
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <div className="flex flex-col gap-1">
                  <span className="text-[16px] text-[#5B5D6B]">
                    Ready to spend
                  </span>
                  <h1 className="font-heading text-[48px] font-semibold leading-[1.05] tracking-[-0.04em] tabular-nums text-[#0A0A0A] sm:text-[72px]">
                    {formatUsd(Number(card.balance_usd ?? 0))}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => setFundModalOpen(true)}
                  className="sp-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 text-[16px]"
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
                    <path d="M10 4v12M4 10h12" />
                  </svg>
                  <span>Add money</span>
                </button>
              </div>

              <PayLinkShareCard username={username} />
            </div>

            <div className="w-full min-w-[min(320px,100%)] flex-[0_1_420px]">
              <VirtualCardDisplay
                card={card}
                username={username}
                onCardSynced={refreshData}
                onActivate={handleActivate}
                onFreezeToggle={handleFreezeToggle}
                onOpenOptions={() => setOptionsOpen(true)}
                busyControl={busyAction === "freeze" || busyAction === "activate"}
              />
            </div>
          </div>

          {/* Bottom Row: Activity (left) & Test your card (right) */}
          <div className="flex flex-wrap items-start gap-6">
            <div className="min-w-0 flex-[999_1_560px]">
              <ActivityFeed
                transactions={transactions}
                fundingOrders={orders}
                cardType={card.card_type}
              />
            </div>

            <div className="w-full min-w-[min(320px,100%)] flex-[1_1_320px]">
              <SandboxControlBar
                card={card}
                webhookCount={webhooks.length}
                busyAction={busyAction}
                feedback={feedback}
                onSimulateApprove={() =>
                  void handleSimulateTx(15, "Spotify", "approved")
                }
                onSimulateDecline={() =>
                  void handleSimulateTx(500, "Test shop", "declined")
                }
                onOpenWebhooks={openWebhooks}
                onResetDemo={() => void handleResetDemo()}
              />
            </div>
          </div>
        </main>
      )}

      {/* Modal: Add Money (CrossChainPaySheet) */}
      {fundModalOpen ? (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setFundModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06060E]/50 sm:items-center sm:p-4"
        >
          <section
            role="dialog"
            aria-label="Add money to your card"
            className="max-h-[92vh] w-full max-w-[480px] overflow-y-auto rounded-t-[18px] bg-[#F9F9F9] px-5 pb-6 pt-5 sm:rounded-[16px] sm:p-7"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-heading text-[22px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
                Add money
              </h2>
              <button
                type="button"
                onClick={() => setFundModalOpen(false)}
                aria-label="Close"
                className="flex h-11 w-11 items-center justify-center rounded-[10px] text-[#0A0A0A] hover:bg-[#EAEAF1]"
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
                  <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
                </svg>
              </button>
            </div>

            <CrossChainPaySheet
              recipientUsername={username}
              cardType={card.card_type}
              hasActiveCard={Boolean(card.vibed_card_id)}
              cardId={card.id}
              hideHeader
              onSuccess={() => void refreshData()}
              onDone={() => setFundModalOpen(false)}
            />
          </section>
        </div>
      ) : null}

      {/* Sheet: Card Options (behind ••• button) */}
      {optionsOpen ? (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setOptionsOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06060E]/50 sm:items-center sm:p-4"
        >
          <section
            role="dialog"
            aria-label="Card options"
            className="flex w-full max-w-[440px] flex-col gap-4 rounded-t-[18px] bg-[#FFFFFF] px-5 pb-7 pt-6 sm:rounded-[16px] sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[22px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
                Card options
              </h2>
              <button
                type="button"
                onClick={() => setOptionsOpen(false)}
                aria-label="Close"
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
                  <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
                </svg>
              </button>
            </div>

            <ul className="m-0 list-none p-0">
              {card.card_type === "standard" ? (
                <li className="border-t border-[#E3E4EA]">
                  <button
                    type="button"
                    onClick={() => void handleFetchWalletCode()}
                    className="flex min-h-[44px] w-full items-center gap-3.5 border-0 bg-transparent py-3.5 text-left text-[#0A0A0A]"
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
                      className="shrink-0"
                    >
                      <rect x="5.5" y="2.8" width="9" height="14.4" rx="2" />
                      <path d="M9 14.6h2" />
                    </svg>
                    <span className="flex flex-col">
                      <strong className="font-semibold">
                        Add to Apple Pay or Google Pay
                      </strong>
                      <span className="text-[15px] leading-[1.4] text-[#5B5D6B]">
                        Get the link or code your phone asks for
                      </span>
                    </span>
                  </button>
                </li>
              ) : null}

              <li className="border-t border-[#E3E4EA]">
                <button
                  type="button"
                  onClick={() => void handleResetDemo()}
                  className="flex min-h-[44px] w-full items-center gap-3.5 border-0 bg-transparent py-3.5 text-left text-[#0A0A0A]"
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
                    className="shrink-0"
                  >
                    <path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5V7h-3.5" />
                  </svg>
                  <span className="flex flex-col">
                    <strong className="font-semibold">Reset the demo</strong>
                    <span className="text-[15px] leading-[1.4] text-[#5B5D6B]">
                      Puts the balance and activity back
                    </span>
                  </span>
                </button>
              </li>

              <li className="border-t border-[#E3E4EA]">
                <button
                  type="button"
                  onClick={() => {
                    setOptionsOpen(false);
                    setCloseConfirmOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3.5 border-0 bg-transparent py-3.5 text-left text-[#B4232F]"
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
                    className="shrink-0"
                  >
                    <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
                  </svg>
                  <span className="flex flex-col">
                    <strong className="font-semibold">Close this card</strong>
                    <span className="text-[15px] leading-[1.4] text-[#5B5D6B]">
                      Permanent
                    </span>
                  </span>
                </button>
              </li>
            </ul>
          </section>
        </div>
      ) : null}

      {/* Modal: Close Card Confirmation */}
      {closeConfirmOpen ? (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCloseConfirmOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06060E]/50 sm:items-center sm:p-4"
        >
          <section
            role="dialog"
            aria-label="Confirm closing card"
            className="flex w-full max-w-[440px] flex-col gap-4 rounded-t-[18px] bg-[#FFFFFF] px-5 pb-7 pt-6 sm:rounded-[16px] sm:p-6"
          >
            <h2 className="font-heading text-[24px] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0A0A0A]">
              Close card {card.last4 ?? ""}?
            </h2>
            <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
              {Number(card.balance_usd ?? 0) > 0
                ? `You still have ${formatUsd(Number(card.balance_usd))} on it. Spend that first, because a closed card can't be reopened.`
                : "A closed card can't be reopened. Your pay link will move to your next card."}
            </p>
            <button
              type="button"
              onClick={() => setCloseConfirmOpen(false)}
              className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
            >
              Keep my card
            </button>
            <button
              type="button"
              onClick={() => void handleCloseCardConfirmed()}
              className="sp-btn-danger flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
            >
              Close it anyway
            </button>
            <p className="text-[15px] leading-[1.5] text-[#5B5D6B]">
              Only need to stop purchases for a while? Freeze it instead.
            </p>
          </section>
        </div>
      ) : null}

      {/* Modal: Pay with your phone (Apple Pay / Google Pay) */}
      {walletModalOpen ? (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setWalletModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06060E]/50 sm:items-center sm:p-4"
        >
          <section
            role="dialog"
            aria-label="Pay with your phone"
            className="flex w-full max-w-[460px] flex-col gap-5 rounded-t-[18px] bg-[#FFFFFF] px-5 pb-7 pt-6 sm:rounded-[16px] sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="font-heading text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#0A0A0A]">
                  Pay with your phone
                </h2>
                <p className="text-[16px] leading-[1.5] text-[#5B5D6B]">
                  Add your card in Apple Pay or Google Pay.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                aria-label="Close"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-[#0A0A0A] hover:bg-[#F1F1F5]"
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
                  <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
                </svg>
              </button>
            </div>

            {walletLoading ? (
              <div className="h-28 rounded-[14px] bg-[#E6E7EE]" />
            ) : walletData?.error ? (
              <div className="rounded-[12px] bg-[#FDECEE] px-4 py-3.5 text-[15px] text-[#B4232F]">
                {walletData.error}
              </div>
            ) : walletData?.status === "link" && walletData.wallet_link ? (
              <div className="flex flex-col gap-3.5 rounded-[14px] bg-[#ECEDFF] p-5">
                <p className="text-[15px] text-[#0A0A0A]">
                  Open this link on your phone to add your card directly to
                  Apple Wallet or Google Wallet.
                </p>
                <a
                  href={walletData.wallet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="sp-btn-primary flex min-h-[48px] w-full items-center justify-center px-5 text-[16px] no-underline"
                >
                  Open wallet link
                </a>
              </div>
            ) : (
              <ol className="m-0 flex flex-col gap-2.5 pl-5 text-[16px] text-[#0A0A0A]">
                <li>Open Apple Wallet or Google Wallet and tap Add card.</li>
                <li>Enter the card number from Show details.</li>
                <li>
                  If it asks for a code, it will appear at the top of your
                  dashboard.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => void handleFetchWalletCode()}
              className="sp-btn-text self-start px-3 py-2 text-[15px]"
            >
              Get a new link
            </button>
          </section>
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
