import { Suspense } from "react";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { CrossChainPaySheet } from "@/components/CrossChainPaySheet";
import { PayLinkNotFound } from "@/components/PayLinkNotFound";
import { BrandLogo, StatusLabel } from "@/components/ui/Primitives";
import { usernameSchema } from "@/lib/validators";

// Section 10.4: Public /pay/[username] loader exposes ONLY { username, card_type, has_active_card }
async function PublicPayLoader({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) {
    return <PayLinkNotFound attemptedUsername={username} />;
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username")
    .eq("username", parsed.data)
    .maybeSingle();

  if (!profile) {
    return <PayLinkNotFound attemptedUsername={parsed.data} />;
  }

  const { data: card } = await admin
    .from("cards")
    .select("card_type, vibed_card_id")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const cardType = (card?.card_type as "online" | "standard") ?? "online";
  const hasActiveCard = Boolean(card?.vibed_card_id);

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0A0A0A] lg:flex">
      {/* Desktop Left Arch Column */}
      <aside className="relative isolate hidden min-h-screen flex-1 flex-col justify-between overflow-hidden bg-[#0A0A0A] px-12 pb-12 pt-6 text-[#F9F9F9] lg:flex">
        <img
          src="/images/arch-doorway-tall.jpg"
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_45%]"
        />

        <header className="flex items-center gap-3.5">
          <Link
            href="/"
            aria-label="SpendPort home"
            className="inline-flex min-h-[44px] items-center"
          >
            <BrandLogo variant="white-on-blue" height={28} />
          </Link>
          <span className="inline-flex h-[26px] items-center rounded-[6px] border border-[#C9CCFF] px-[9px] text-[14px] leading-none text-[#FFFFFF]">
            Sandbox
          </span>
        </header>

        <div className="mx-auto my-auto w-full max-w-[400px]">
          <div
            className="relative isolate w-full overflow-hidden rounded-[16px] bg-[#14163F] text-[#F9F9F9] shadow-[0_30px_70px_rgba(0,0,0,0.5)]"
            style={{ aspectRatio: "1.586 / 1" }}
          >
            <img
              src="/images/card-line-pattern.jpg"
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-[0.42] mix-blend-screen"
            />
            <div className="absolute inset-0 flex flex-col justify-between p-[7%_7.5%]">
              <div className="flex items-start justify-between">
                <BrandLogo variant="white-on-blue" height={24} />
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[14px] leading-[1.3] text-[#C3C6F5]">
                    Pay to
                  </span>
                  <span className="font-heading text-[19px] font-semibold leading-[1.2] tracking-[0.02em] text-[#F9F9F9]">
                    @{profile.username}
                  </span>
                  <span className="text-[15px] leading-[1.3] text-[#F9F9F9]">
                    {cardType === "standard" ? "Tap-to-Pay Card" : "Online Card"}
                  </span>
                </div>
                <span className="font-heading text-[15px] font-semibold tracking-[-0.01em] text-[#F9F9F9]">
                  Mastercard
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="h-6" />
      </aside>

      {/* Mobile Header + Right Checkout Form */}
      <div className="flex flex-1 flex-col lg:items-center lg:justify-center lg:p-12">
        <header className="flex items-center justify-between px-5 pt-2 pb-4 lg:hidden">
          <Link
            href="/"
            aria-label="SpendPort home"
            className="inline-flex min-h-[44px] items-center"
          >
            <BrandLogo variant="on-light" height={28} />
          </Link>
          <StatusLabel tone="sandbox">Sandbox</StatusLabel>
        </header>

        <main className="mx-auto w-full max-w-[460px] px-5 pb-8 lg:px-0 lg:pb-0">
          <CrossChainPaySheet
            recipientUsername={profile.username}
            cardType={cardType}
            hasActiveCard={hasActiveCard}
          />
        </main>
      </div>
    </div>
  );
}

export default function PublicPayPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9F9F9] px-5 py-12">
          <div className="mx-auto max-w-[460px] space-y-4">
            <div className="h-10 w-48 rounded-[10px] bg-[#E6E7EE]" />
            <div className="h-12 w-full rounded-[10px] bg-[#E6E7EE]" />
            <div className="h-24 w-full rounded-[14px] bg-[#E6E7EE]" />
          </div>
        </div>
      }
    >
      <PublicPayLoader params={params} />
    </Suspense>
  );
}
