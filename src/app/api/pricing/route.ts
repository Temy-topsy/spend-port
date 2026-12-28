import { NextResponse } from "next/server";
import { getPricing, VibedApiError, type VibedPricing } from "@/lib/providers/vibed";

let cachedPricing: { data: VibedPricing; expiresAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function GET() {
  const now = Date.now();
  if (cachedPricing && cachedPricing.expiresAt > now) {
    return NextResponse.json(cachedPricing.data, { status: 200 });
  }

  try {
    const pricing = await getPricing();
    cachedPricing = {
      data: pricing,
      expiresAt: now + CACHE_TTL_MS,
    };
    return NextResponse.json(pricing, { status: 200 });
  } catch (err) {
    if (err instanceof VibedApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: { code: "PRICING_ERROR", message: "Unable to load Vibed pricing" } },
      { status: 500 }
    );
  }
}
