import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWebhookSignature } from "@/lib/providers/vibed";

interface VibedWebhookBody {
  id: string;
  type: string;
  created_at?: string;
  data?: Record<string, unknown>;
}

function asString(val: unknown): string | null {
  return typeof val === "string" && val.length > 0 ? val : null;
}

function asNumber(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-vibed-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: { code: "INVALID_SIGNATURE", message: "Invalid webhook signature" } },
      { status: 401 }
    );
  }

  let event: VibedWebhookBody;
  try {
    event = JSON.parse(rawBody) as VibedWebhookBody;
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Invalid JSON payload" } },
      { status: 400 }
    );
  }

  if (!event || typeof event.id !== "string" || typeof event.type !== "string") {
    return NextResponse.json(
      { error: { code: "BAD_EVENT", message: "Missing event id or type" } },
      { status: 400 }
    );
  }

  const data = event.data && typeof event.data === "object" ? event.data : {};
  const paymentObj =
    data.payment && typeof data.payment === "object"
      ? (data.payment as Record<string, unknown>)
      : null;

  const vibedCardId =
    asString(data.card_id) ?? asString(paymentObj?.card_id) ?? null;
  const clientRef =
    asString(data.client_ref) ?? asString(paymentObj?.client_ref) ?? null;

  const admin = createAdminClient();

  // Atomic deduplication via UNIQUE constraint on vibed_event_id
  const { data: insertedRows, error: insertError } = await admin
    .from("webhook_events")
    .upsert(
      {
        vibed_event_id: event.id,
        event_type: event.type,
        card_id: vibedCardId,
        client_ref: clientRef,
        signature_verified: true,
        payload: event,
      },
      { onConflict: "vibed_event_id", ignoreDuplicates: true }
    )
    .select("id");

  if (insertError) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Failed to record webhook event" } },
      { status: 500 }
    );
  }

  // Duplicate delivery: already processed, acknowledge immediately
  if (!insertedRows || insertedRows.length === 0) {
    return NextResponse.json({ received: true, duplicate: true }, { status: 200 });
  }

  // Helper to resolve our internal card row
  async function findCard() {
    if (vibedCardId) {
      const { data: byVibedId } = await admin
        .from("cards")
        .select("id, user_id, card_type, status, balance_usd, last4")
        .eq("vibed_card_id", vibedCardId)
        .maybeSingle();
      if (byVibedId) return byVibedId;
    }
    if (clientRef) {
      const { data: byClientRef } = await admin
        .from("cards")
        .select("id, user_id, card_type, status, balance_usd, last4")
        .eq("client_ref", clientRef)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (byClientRef) return byClientRef;
    }
    return null;
  }

  switch (event.type) {
    case "payment.completed": {
      const paymentId = asString(paymentObj?.id) ?? asString(data.payment_id);
      const amountUsd =
        asNumber(paymentObj?.amount_usd) ?? asNumber(data.amount_usd);
      const cardRow = await findCard();

      if (paymentId) {
        await admin
          .from("funding_orders")
          .update({
            status: "completed",
            ...(cardRow ? { card_id: cardRow.id } : {}),
          })
          .eq("vibed_payment_id", paymentId);
      }

      if (cardRow) {
        const nextStatus =
          cardRow.status === "unfunded" || cardRow.status === "issuing"
            ? cardRow.card_type === "online"
              ? "active"
              : "activation_pending"
            : cardRow.status;

        const nextBalance =
          amountUsd !== null
            ? Number(cardRow.balance_usd ?? 0) + amountUsd
            : Number(cardRow.balance_usd ?? 0);

        await admin
          .from("cards")
          .update({
            ...(vibedCardId ? { vibed_card_id: vibedCardId } : {}),
            status: nextStatus,
            balance_usd: nextBalance,
          })
          .eq("id", cardRow.id);

        if (paymentId && amountUsd !== null) {
          await admin.from("card_transactions").upsert(
            {
              card_id: cardRow.id,
              vibed_tx_id: `payment_${paymentId}`,
              type: "topup",
              merchant_name: "SpendPort Card Load",
              amount_usd: amountUsd,
              status: "completed",
            },
            { onConflict: "vibed_tx_id", ignoreDuplicates: true }
          );
        }
      }
      break;
    }

    case "payment.failed":
    case "payment.expired":
    case "payment.underpaid": {
      const paymentId = asString(paymentObj?.id) ?? asString(data.payment_id);
      if (paymentId) {
        await admin
          .from("funding_orders")
          .update({ status: "failed" })
          .eq("vibed_payment_id", paymentId);
      }
      break;
    }

    case "card.issued": {
      const cardRow = await findCard();
      if (cardRow) {
        const last4 = asString(data.last4);
        const activationPending = data.activation_pending === true;
        const nextStatus =
          cardRow.card_type === "online"
            ? "active"
            : activationPending || !last4
              ? "activation_pending"
              : "active";

        await admin
          .from("cards")
          .update({
            ...(vibedCardId ? { vibed_card_id: vibedCardId } : {}),
            ...(last4 ? { last4 } : {}),
            status: nextStatus,
          })
          .eq("id", cardRow.id);
      }
      break;
    }

    case "card.failed": {
      const cardRow = await findCard();
      if (cardRow) {
        await admin
          .from("cards")
          .update({ status: "failed" })
          .eq("id", cardRow.id);
      }
      break;
    }

    case "topup.completed": {
      const cardRow = await findCard();
      if (cardRow) {
        const balanceUsd = asNumber(data.balance_usd);
        const nextStatus =
          cardRow.status === "unfunded" || cardRow.status === "issuing"
            ? cardRow.card_type === "online"
              ? "active"
              : "activation_pending"
            : cardRow.status;

        await admin
          .from("cards")
          .update({
            ...(vibedCardId ? { vibed_card_id: vibedCardId } : {}),
            status: nextStatus,
            ...(balanceUsd !== null ? { balance_usd: balanceUsd } : {}),
          })
          .eq("id", cardRow.id);
      }
      break;
    }

    case "card.transaction": {
      const cardRow = await findCard();
      if (cardRow) {
        const txId =
          asString(data.id) ??
          asString(data.transaction_id) ??
          `evt_${event.id}`;
        const rawAmount = asNumber(data.amount_usd) ?? 0;
        const txStatus = asString(data.status) ?? "success";
        const declineReason = asString(data.decline_reason);
        const merchantName =
          asString(data.merchant) ?? asString(data.description) ?? "Card Transaction";
        const rawType = asString(data.type);

        let txType: "topup" | "purchase" | "decline" | "refund" = "purchase";
        if (declineReason || txStatus === "declined" || txStatus === "failed") {
          txType = "decline";
        } else if (rawType === "refund") {
          txType = "refund";
        } else if (rawType === "topup" || rawAmount > 0) {
          txType = "topup";
        }

        await admin.from("card_transactions").upsert(
          {
            card_id: cardRow.id,
            vibed_tx_id: txId,
            type: txType,
            merchant_name: merchantName,
            amount_usd: Math.abs(rawAmount),
            status: txStatus,
            decline_reason: declineReason,
          },
          { onConflict: "vibed_tx_id", ignoreDuplicates: true }
        );

        const balanceUsd = asNumber(data.balance_usd);
        if (balanceUsd !== null) {
          await admin
            .from("cards")
            .update({ balance_usd: balanceUsd })
            .eq("id", cardRow.id);
        }
      }
      break;
    }

    case "card.otp":
    case "test.ping":
    default:
      // Event is already stored in webhook_events for Realtime inspection.
      break;
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
