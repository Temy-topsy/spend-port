import { NextResponse } from "next/server";
import { fetchCrossChainQuote } from "@/lib/quotes";
import { quoteRequestSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`quotes:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many quote requests. Try again shortly.",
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

  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid quote request",
        },
      },
      { status: 400 }
    );
  }

  try {
    const quote = await fetchCrossChainQuote(
      parsed.data.sourceChain,
      parsed.data.sourceToken,
      parsed.data.amountUsd
    );
    return NextResponse.json({ quote }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch cross-chain quote";
    return NextResponse.json(
      { error: { code: "QUOTE_UNAVAILABLE", message } },
      { status: 502 }
    );
  }
}
