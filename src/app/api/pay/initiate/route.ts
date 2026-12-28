import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPayment, VibedApiError } from "@/lib/providers/vibed";
import { initiatePaymentSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pay-initiate:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many payment requests. Try again shortly.",
        },
      },
      { status: 429 }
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

  const parsed = initiatePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid payment request",
        },
      },
      { status: 400 }
    );
  }

  const {
    cardId,
    recipientUsername,
    amountUsd,
    sourceChain,
    sourceToken,
    mode,
    quotePayload,
  } = parsed.data;

  const admin = createAdminClient();
  let targetUserId: string;
  let profile: {
    id: string;
    username: string;
    email: string;
    phone: string | null;
  } | null = null;

  if (recipientUsername) {
    const { data: recipientProfile } = await admin
      .from("profiles")
      .select("id, username, email, phone")
      .eq("username", recipientUsername)
      .maybeSingle();

    if (!recipientProfile) {
      return NextResponse.json(
        { error: { code: "RECIPIENT_NOT_FOUND", message: "Recipient not found" } },
        { status: 404 }
      );
    }
    profile = recipientProfile;
    targetUserId = recipientProfile.id;
  } else {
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

    const { data: ownProfile } = await admin
      .from("profiles")
      .select("id, username, email, phone")
      .eq("id", user.id)
      .maybeSingle();

    if (!ownProfile) {
      return NextResponse.json(
        {
          error: {
            code: "PROFILE_NOT_FOUND",
            message: "Complete onboarding first",
          },
        },
        { status: 400 }
      );
    }
    profile = ownProfile;
    targetUserId = user.id;
  }

  const cardQuery = admin
    .from("cards")
    .select("id, user_id, vibed_card_id, card_type, label, status")
    .eq("user_id", targetUserId);

  const { data: card } =
    cardId && !recipientUsername
      ? await cardQuery.eq("id", cardId).maybeSingle()
      : await cardQuery
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

  if (!card) {
    return NextResponse.json(
      { error: { code: "CARD_NOT_FOUND", message: "Card not found" } },
      { status: 404 }
    );
  }

  if (card.user_id !== targetUserId) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Card ownership mismatch" } },
      { status: 403 }
    );
  }

  const isFirstCardIssue = !card.vibed_card_id;
  if (isFirstCardIssue && amountUsd < 10) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_AMOUNT",
          message:
            "Minimum amount for initial card issuance and first load is $10.00",
        },
      },
      { status: 400 }
    );
  }

  if (!isFirstCardIssue && amountUsd < 9) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_AMOUNT",
          message: "Minimum repeat top-up amount is $9.00",
        },
      },
      { status: 400 }
    );
  }

  const idempotencyKey = crypto.randomUUID();

  try {
    const vibedPayment = await createPayment(
      isFirstCardIssue
        ? {
            type: "card",
            amount_usd: amountUsd,
            client_ref: targetUserId,
            email: profile.email,
            name: card.label,
            card_type: card.card_type as "online" | "standard",
            ...(card.card_type === "standard" && profile.phone
              ? { phone: profile.phone }
              : {}),
          }
        : {
            type: "topup",
            card_id: card.vibed_card_id!,
            amount_usd: amountUsd,
            client_ref: targetUserId,
          },
      idempotencyKey
    );

    const { data: order, error: orderError } = await admin
      .from("funding_orders")
      .insert({
        recipient_user_id: targetUserId,
        card_id: card.id,
        mode,
        source_chain: sourceChain,
        source_token: sourceToken,
        amount_usd: amountUsd,
        quote_payload: quotePayload ?? null,
        vibed_payment_id: vibedPayment.id,
        vibed_deposit_address: vibedPayment.pay_address,
        idempotency_key: idempotencyKey,
        status: "vibed_pending",
      })
      .select("id, mode, source_chain, source_token, amount_usd, vibed_payment_id, vibed_deposit_address, status, created_at")
      .single();

    if (orderError) {
      return NextResponse.json(
        { error: { code: "ORDER_SAVE_FAILED", message: orderError.message } },
        { status: 500 }
      );
    }

    if (isFirstCardIssue && card.status === "unfunded") {
      await admin
        .from("cards")
        .update({ status: "issuing" })
        .eq("id", card.id);
    }

    return NextResponse.json(
      {
        order,
        payment: {
          id: vibedPayment.id,
          pay_amount: vibedPayment.pay_amount,
          pay_currency: vibedPayment.pay_currency,
          pay_network: vibedPayment.pay_network,
          pay_address: vibedPayment.pay_address,
          checkout_url: vibedPayment.checkout_url,
          expires_at: vibedPayment.expires_at,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      {
        error: {
          code: "PAYMENT_INITIATE_FAILED",
          message: "Failed to initiate Vibed payment",
        },
      },
      { status: 500 }
    );
  }
}
