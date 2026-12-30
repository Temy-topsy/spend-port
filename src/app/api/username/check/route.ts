import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { usernameSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`username-check:${ip}`, 40, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests" } },
      { status: 429 }
    );
  }

  const url = new URL(req.url);
  const raw = url.searchParams.get("username") ?? "";
  const parsed = usernameSchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json(
      {
        available: false,
        reason: parsed.error.issues[0]?.message ?? "Invalid username",
      },
      { status: 200 }
    );
  }

  const username = parsed.data;
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("profiles")
    .select("username")
    .eq("username", username)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ available: true, username }, { status: 200 });
  }

  // Find a free suggestion
  const base = username.slice(0, 14);
  const candidates = [`${base}_pays`, `${base}_card`, `${base}2`, `${base}99`];
  const { data: takenRows } = await admin
    .from("profiles")
    .select("username")
    .in("username", candidates);

  const takenSet = new Set((takenRows ?? []).map((r) => r.username));
  const suggestion =
    candidates.find((c) => !takenSet.has(c)) ?? `${base.slice(0, 12)}_${Math.floor(10 + Math.random() * 89)}`;

  return NextResponse.json(
    { available: false, username, suggestion },
    { status: 200 }
  );
}
