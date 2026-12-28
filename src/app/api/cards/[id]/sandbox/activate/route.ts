import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCard,
  simulateActivation,
  VibedApiError,
} from "@/lib/providers/vibed";

export async function POST(
  _req: Request,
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
      { error: { code: "CARD_NOT_ISSUED", message: "Fund the card before activating it" } },
      { status: 409 }
    );
  }

  try {
    const simResult = await simulateActivation(
      card.vibed_card_id,
      `activate-${card.id}-${crypto.randomUUID().slice(0, 8)}`
    );
    const vibedCard = await getCard(card.vibed_card_id, false).catch(() => null);

    const { data: updatedCard } = await admin
      .from("cards")
      .update({
        status: vibedCard?.activation_pending ? "activation_pending" : "active",
        ...(vibedCard?.last4 ? { last4: vibedCard.last4 } : {}),
        ...(typeof vibedCard?.balance_usd === "number"
          ? { balance_usd: vibedCard.balance_usd }
          : {}),
      })
      .eq("id", card.id)
      .select("*")
      .single();

    return NextResponse.json(
      { ok: true, card: updatedCard, sandbox: simResult },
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
      { error: { code: "ACTIVATE_FAILED", message: "Failed to activate sandbox card" } },
      { status: 500 }
    );
  }
}
