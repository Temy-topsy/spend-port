import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCard, getTransactions, VibedApiError } from "@/lib/providers/vibed";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(req.url);
  const reveal = url.searchParams.get("reveal") === "true";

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

  const admin = createAdminClient();
  const { data: card } = await admin
    .from("cards")
    .select("*")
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
    if (reveal) {
      return NextResponse.json(
        {
          error: {
            code: "CARD_NOT_ISSUED",
            message: "Fund your card first to issue and reveal card details",
          },
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ card, vibed: null }, { status: 200 });
  }

  try {
    const vibedCard = await getCard(card.vibed_card_id, reveal);

    const nextStatus = vibedCard.activation_pending
      ? "activation_pending"
      : vibedCard.frozen
        ? "frozen"
        : vibedCard.status === "active"
          ? "active"
          : vibedCard.status;

    // Persist only non-sensitive metadata (never PAN, CVV, or billing_address)
    const { data: updatedCard } = await admin
      .from("cards")
      .update({
        status: nextStatus,
        ...(vibedCard.last4 ? { last4: vibedCard.last4 } : {}),
        ...(typeof vibedCard.balance_usd === "number"
          ? { balance_usd: vibedCard.balance_usd }
          : {}),
      })
      .eq("id", card.id)
      .select("*")
      .single();

    if (!reveal) {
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
      }
    }

    const responseHeaders = new Headers();
    if (reveal) {
      responseHeaders.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, private"
      );
      responseHeaders.set("Pragma", "no-cache");
    }

    return NextResponse.json(
      {
        card: updatedCard ?? card,
        vibed: vibedCard,
      },
      { status: 200, headers: responseHeaders }
    );
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: { code: "CARD_FETCH_FAILED", message: "Failed to fetch card details" } },
      { status: 500 }
    );
  }
}
