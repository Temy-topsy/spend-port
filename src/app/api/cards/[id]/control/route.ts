import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  closeCard,
  freezeCard,
  unfreezeCard,
  VibedApiError,
} from "@/lib/providers/vibed";
import { cardControlSchema } from "@/lib/validators";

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

  const parsed = cardControlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid card control action",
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
      { error: { code: "CARD_NOT_ISSUED", message: "Card has not been issued yet" } },
      { status: 409 }
    );
  }

  const idemKey = `ctrl-${parsed.data.action}-${card.id}-${crypto.randomUUID().slice(0, 8)}`;

  try {
    let res;
    if (parsed.data.action === "freeze") {
      res = await freezeCard(card.vibed_card_id, idemKey);
    } else if (parsed.data.action === "unfreeze") {
      res = await unfreezeCard(card.vibed_card_id, idemKey);
    } else {
      res = await closeCard(card.vibed_card_id, idemKey);
    }

    const nextStatus =
      parsed.data.action === "freeze"
        ? "frozen"
        : parsed.data.action === "unfreeze"
          ? "active"
          : "closed";

    const { data: updated } = await admin
      .from("cards")
      .update({ status: nextStatus })
      .eq("id", card.id)
      .select("*")
      .single();

    return NextResponse.json({ card: updated, vibed: res }, { status: 200 });
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: { code: "CONTROL_FAILED", message: "Failed to update card status" } },
      { status: 500 }
    );
  }
}
