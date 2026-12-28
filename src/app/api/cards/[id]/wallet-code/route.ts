import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getWalletCode, VibedApiError } from "@/lib/providers/vibed";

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
      {
        error: {
          code: "CARD_NOT_ISSUED",
          message: "Card must be funded and issued before requesting a wallet code",
        },
      },
      { status: 409 }
    );
  }

  try {
    const result = await getWalletCode(
      card.vibed_card_id,
      `wallet-${card.id}-${crypto.randomUUID().slice(0, 8)}`
    );
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    });
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: { code: "WALLET_CODE_FAILED", message: "Failed to generate wallet code" } },
      { status: 500 }
    );
  }
}
