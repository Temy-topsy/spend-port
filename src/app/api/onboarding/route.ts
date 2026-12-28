import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { onboardingSchema } from "@/lib/validators";

export async function POST(req: Request) {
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

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid onboarding input",
        },
      },
      { status: 400 }
    );
  }

  const { username, cardType, phone, label } = parsed.data;
  const admin = createAdminClient();

  const { data: existingUsername } = await admin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .neq("id", user.id)
    .maybeSingle();

  if (existingUsername) {
    return NextResponse.json(
      {
        error: {
          code: "USERNAME_TAKEN",
          message: `@${username} is already claimed. Please choose another.`,
        },
      },
      { status: 409 }
    );
  }

  const email = user.email ?? `${username}@spendport.demo`;
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: user.id,
      username,
      email,
      phone: cardType === "standard" ? (phone ?? null) : null,
    },
    { onConflict: "id" }
  );

  if (profileError) {
    return NextResponse.json(
      { error: { code: "PROFILE_SAVE_FAILED", message: profileError.message } },
      { status: 500 }
    );
  }

  const { data: existingCard } = await admin
    .from("cards")
    .select("id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!existingCard) {
    const { error: cardError } = await admin.from("cards").insert({
      user_id: user.id,
      client_ref: user.id,
      card_type: cardType,
      label: label || `@${username} Card`,
      status: "unfunded",
      balance_usd: 0,
    });

    if (cardError) {
      return NextResponse.json(
        { error: { code: "CARD_CREATE_FAILED", message: cardError.message } },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, redirectTo: "/dashboard" }, { status: 200 });
}
