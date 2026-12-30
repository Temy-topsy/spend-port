import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  createPayment,
  getCard,
  getPayment,
  simulatePayment,
} from "@/lib/providers/vibed";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`demo:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Try again shortly.",
        },
      },
      { status: 429 }
    );
  }

  const demoTag = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
  const username = `demo_${demoTag}`;
  const email = `${username}@spendport.demo`;
  const password = crypto.randomBytes(24).toString("hex");

  const admin = createAdminClient();
  const { data: created, error: createErr } = await admin.auth.admin.createUser(
    {
      email,
      password,
      email_confirm: true,
      user_metadata: { is_demo: true },
    }
  );

  if (createErr || !created.user) {
    return NextResponse.json(
      {
        error: {
          code: "DEMO_CREATE_FAILED",
          message: createErr?.message ?? "Could not create demo account",
        },
      },
      { status: 500 }
    );
  }

  const userId = created.user.id;

  const supabase = await createClient();
  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInErr) {
    return NextResponse.json(
      { error: { code: "DEMO_SIGNIN_FAILED", message: signInErr.message } },
      { status: 500 }
    );
  }

  // Create profile & initial Online Card
  await admin.from("profiles").upsert(
    {
      id: userId,
      username,
      email,
      phone: null,
    },
    { onConflict: "id" }
  );

  const { data: cardRow } = await admin
    .from("cards")
    .insert({
      user_id: userId,
      client_ref: userId,
      card_type: "online",
      label: `@${username}`,
      status: "unfunded",
      balance_usd: 0,
    })
    .select("id")
    .single();

  // Seed a real funded Vibed Sandbox Online Card so the demo opens ready to spend
  if (cardRow?.id && process.env.VIBED_API_KEY) {
    const seedAmountUsd = 100;
    const idempotencyKey = crypto.randomUUID();
    try {
      const vibedPayment = await createPayment(
        {
          type: "card",
          amount_usd: seedAmountUsd,
          client_ref: userId,
          email,
          name: `@${username}`,
          card_type: "online",
        },
        idempotencyKey
      );

      await admin.from("funding_orders").insert({
        recipient_user_id: userId,
        card_id: cardRow.id,
        mode: "sandbox_instant",
        source_chain: "base",
        source_token: "USDC",
        amount_usd: seedAmountUsd,
        vibed_payment_id: vibedPayment.id,
        vibed_deposit_address: vibedPayment.pay_address,
        idempotency_key: idempotencyKey,
        status: "vibed_pending",
      });

      await simulatePayment(
        vibedPayment.id,
        `demo-seed-${demoTag}-${crypto.randomUUID().slice(0, 6)}`
      );

      const paymentStatus = await getPayment(vibedPayment.id);

      await admin
        .from("funding_orders")
        .update({
          status:
            paymentStatus.status === "completed" ? "completed" : "vibed_pending",
        })
        .eq("vibed_payment_id", vibedPayment.id);

      if (paymentStatus.card_id) {
        const vibedCard = await getCard(paymentStatus.card_id, false).catch(
          () => null
        );
        const nextStatus = vibedCard
          ? vibedCard.activation_pending
            ? "activation_pending"
            : vibedCard.status === "active"
              ? "active"
              : vibedCard.status
          : "active";

        await admin
          .from("cards")
          .update({
            vibed_card_id: paymentStatus.card_id,
            status: nextStatus,
            ...(vibedCard?.last4 ? { last4: vibedCard.last4 } : {}),
            balance_usd:
              typeof vibedCard?.balance_usd === "number"
                ? vibedCard.balance_usd
                : seedAmountUsd,
          })
          .eq("id", cardRow.id);

        await admin.from("card_transactions").upsert(
          {
            card_id: cardRow.id,
            vibed_tx_id: `payment_${paymentStatus.id}`,
            type: "topup",
            merchant_name: "Payment from Base",
            amount_usd: seedAmountUsd,
            status: "completed",
          },
          { onConflict: "vibed_tx_id", ignoreDuplicates: true }
        );
      }
    } catch {
      // If Vibed sandbox is momentarily unreachable, user still lands on /dashboard cleanly
    }
  }

  return NextResponse.json(
    { ok: true, redirectTo: "/dashboard" },
    { status: 200 }
  );
}
