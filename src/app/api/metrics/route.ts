import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();

    const [cardsRes, ordersRes, webhooksRes] = await Promise.all([
      admin
        .from("cards")
        .select("id", { count: "exact", head: true })
        .not("vibed_card_id", "is", null),
      admin
        .from("funding_orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "completed"),
      admin
        .from("webhook_events")
        .select("id", { count: "exact", head: true })
        .eq("signature_verified", true),
    ]);

    return NextResponse.json(
      {
        cardsIssued: cardsRes.count ?? 0,
        fundingOrdersProcessed: ordersRes.count ?? 0,
        verifiedWebhooksIngested: webhooksRes.count ?? 0,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        cardsIssued: 0,
        fundingOrdersProcessed: 0,
        verifiedWebhooksIngested: 0,
      },
      { status: 200 }
    );
  }
}
