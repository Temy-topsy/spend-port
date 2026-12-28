import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`demo:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests. Try again shortly." } },
      { status: 429 }
    );
  }

  const demoId = crypto.randomUUID().slice(0, 8);
  const email = `demo_${demoId}@spendport.demo`;
  const password = crypto.randomBytes(24).toString("hex");

  const admin = createAdminClient();
  const { error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { is_demo: true },
  });

  if (createErr) {
    return NextResponse.json(
      { error: { code: "DEMO_CREATE_FAILED", message: createErr.message } },
      { status: 500 }
    );
  }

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

  return NextResponse.json({ ok: true, redirectTo: "/onboarding" }, { status: 200 });
}
