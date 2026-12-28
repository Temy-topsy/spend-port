import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resetSandbox, VibedApiError } from "@/lib/providers/vibed";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`sandbox-reset:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many reset requests. Try again shortly." } },
      { status: 429 }
    );
  }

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

  try {
    const sandboxRes = await resetSandbox(
      `reset-${user.id}-${crypto.randomUUID().slice(0, 8)}`
    );

    const admin = createAdminClient();
    const { data: userCards } = await admin
      .from("cards")
      .select("id")
      .eq("user_id", user.id);

    const cardIds = (userCards ?? []).map((c) => c.id);

    if (cardIds.length > 0) {
      await admin.from("card_transactions").delete().in("card_id", cardIds);
      await admin
        .from("cards")
        .update({
          vibed_card_id: null,
          status: "unfunded",
          last4: null,
          balance_usd: 0,
        })
        .in("id", cardIds);
    }

    await admin
      .from("funding_orders")
      .delete()
      .eq("recipient_user_id", user.id);

    await admin
      .from("webhook_events")
      .delete()
      .eq("client_ref", user.id);

    return NextResponse.json({ ok: true, sandbox: sandboxRes }, { status: 200 });
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: { code: "RESET_FAILED", message: "Failed to reset sandbox state" } },
      { status: 500 }
    );
  }
}
