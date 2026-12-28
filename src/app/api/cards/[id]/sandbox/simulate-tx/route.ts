import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCard,
  getTransactions,
  simulateTransaction,
  VibedApiError,
} from "@/lib/providers/vibed";
import { simulateTxSchema } from "@/lib/validators";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required" } },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Invalid JSON body" } },
      { status: 400 }
    );
  }

  const parsed = simulateTxSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid transaction payload",
        },
      },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: card } = await admin
    .from("cards")
    .select("id, user_id, vibed_card_id")
    .eq("id", id)
    .maybeSingle();

  if (!card) {
    return NextResponse.json(
      { error: { code: "CARD_NOT_FOUND", message: "Card not found" } },
      { status: 404 }
    );
  }

  if (card.user_id !== user.id) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "You do not own this card" } },
      { status: 403 }
    );
  }

  if (!card.vibed_card_id) {
    return NextResponse.json(
      { error: { code: "CARD_NOT_ISSUED", message: "Fund and activate your card first" } },
      { status: 409 }
    );
  }

  try {
    const simResult = await simulateTransaction(
      card.vibed_card_id,
      parsed.data,
      `simtx-${card.id}-${crypto.randomUUID().slice(0, 8)}`
    );

    const vibedCard = await getCard(card.vibed_card_id, false).catch(() => null);
    if (vibedCard && typeof vibedCard.balance_usd === "number") {
      await admin
        .from("cards")
        .update({ balance_usd: vibedCard.balance_usd })
        .eq("id", card.id);
    }

    const txRes = await getTransactions(card.vibed_card_id).catch(() => null);
    if (txRes?.data?.length) {
      const rows = txRes.data.map((tx) => {
        const isDecline =
          Boolean(tx.decline_reason) ||
          tx.status === "declined" ||
          tx.status === "failed";
        const txType = isDecline
          ? "decline"
          : tx.amount_usd > 0
            ? "topup"
            : "purchase";
        return {
          card_id: card.id,
          vibed_tx_id: tx.id,
          type: txType,
          merchant_name: tx.description || "Card Transaction",
          amount_usd: Math.abs(tx.amount_usd),
          status: tx.status,
          decline_reason: tx.decline_reason,
        };
      });
      await admin
        .from("card_transactions")
        .upsert(rows, { onConflict: "vibed_tx_id", ignoreDuplicates: true });
    } else {
      await admin.from("card_transactions").insert({
        card_id: card.id,
        vibed_tx_id: `sim_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`,
        type: parsed.data.outcome === "declined" ? "decline" : "purchase",
        merchant_name: parsed.data.merchant,
        amount_usd: parsed.data.amount_usd,
        status: parsed.data.outcome === "declined" ? "declined" : "success",
        decline_reason:
          parsed.data.outcome === "declined" ? "Simulated decline" : null,
      });
    }

    return NextResponse.json(
      { ok: true, sandbox: simResult, vibedCard },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: { code: "SIMULATE_TX_FAILED", message: "Failed to simulate transaction" } },
      { status: 500 }
    );
  }
}
