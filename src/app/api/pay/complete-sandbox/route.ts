import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createPublicClient, http } from "viem";
import { baseSepolia } from "viem/chains";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getCard,
  getPayment,
  simulatePayment,
  VibedApiError,
} from "@/lib/providers/vibed";
import { completeSandboxSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

async function verifyBaseSepoliaReceipt(txHash: string): Promise<boolean> {
  if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return false;
  }

  const rpcUrl =
    process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || "https://sepolia.base.org";

  const client = createPublicClient({
    chain: baseSepolia,
    transport: http(rpcUrl),
  });

  try {
    const receipt = await client.getTransactionReceipt({
      hash: txHash as `0x${string}`,
    });
    return receipt.status === "success";
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pay-complete:${ip}`, 15, 60_000);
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Invalid JSON body" } },
      { status: 400 }
    );
  }

  const parsed = completeSandboxSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid request",
        },
      },
      { status: 400 }
    );
  }

  const { orderId, sourceTxHash, solanaTxHash } = parsed.data;
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("funding_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: { code: "ORDER_NOT_FOUND", message: "Funding order not found" } },
      { status: 404 }
    );
  }

  if (order.status === "completed") {
    return NextResponse.json(
      { ok: true, alreadyCompleted: true },
      { status: 200 }
    );
  }

  if (!order.vibed_payment_id) {
    return NextResponse.json(
      {
        error: {
          code: "MISSING_PAYMENT_ID",
          message: "Order has no Vibed payment ID",
        },
      },
      { status: 400 }
    );
  }

  // Section 10.4: Verify on-chain Base Sepolia receipt server-side for CCTP V2 mode
  if (order.mode === "testnet_cctp_v2") {
    if (!sourceTxHash) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_SOURCE_TX_HASH",
            message:
              "sourceTxHash is required for Real On-Chain Testnet (CCTP V2) orders",
          },
        },
        { status: 400 }
      );
    }

    const verified = await verifyBaseSepoliaReceipt(sourceTxHash);
    if (!verified) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_TX_RECEIPT",
            message:
              "Base Sepolia transaction receipt not found or did not succeed.",
          },
        },
        { status: 400 }
      );
    }
  }

  try {
    const simResult = await simulatePayment(
      order.vibed_payment_id,
      `sandbox-pay-${order.id}-${crypto.randomUUID().slice(0, 8)}`
    );

    const paymentStatus = await getPayment(order.vibed_payment_id);
    const orderNextStatus =
      paymentStatus.status === "completed" ? "completed" : "vibed_pending";

    await admin
      .from("funding_orders")
      .update({
        status: orderNextStatus,
        ...(sourceTxHash ? { source_tx_hash: sourceTxHash } : {}),
        ...(solanaTxHash ? { solana_tx_hash: solanaTxHash } : {}),
      })
      .eq("id", order.id);

    if (paymentStatus.card_id && order.card_id) {
      const vibedCard = await getCard(paymentStatus.card_id, false).catch(
        () => null
      );
      const nextCardStatus = vibedCard
        ? vibedCard.activation_pending
          ? "activation_pending"
          : vibedCard.frozen
            ? "frozen"
            : vibedCard.status === "active"
              ? "active"
              : vibedCard.status
        : "activation_pending";

      await admin
        .from("cards")
        .update({
          vibed_card_id: paymentStatus.card_id,
          status: nextCardStatus,
          ...(vibedCard?.last4 ? { last4: vibedCard.last4 } : {}),
          ...(typeof vibedCard?.balance_usd === "number"
            ? { balance_usd: vibedCard.balance_usd }
            : {}),
        })
        .eq("id", order.card_id);

      await admin.from("card_transactions").upsert(
        {
          card_id: order.card_id,
          vibed_tx_id: `payment_${paymentStatus.id}`,
          type: "topup",
          merchant_name: `SpendPort Load (${order.source_chain.toUpperCase()} ${order.source_token})`,
          amount_usd: Number(order.amount_usd),
          status: "completed",
        },
        { onConflict: "vibed_tx_id", ignoreDuplicates: true }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        payment: {
          id: paymentStatus.id,
          status: paymentStatus.status,
        },
        sandbox: simResult,
      },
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
      {
        error: {
          code: "SANDBOX_PAY_FAILED",
          message: "Failed to complete sandbox payment",
        },
      },
      { status: 500 }
    );
  }
}
