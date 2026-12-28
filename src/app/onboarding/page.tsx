import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TopNav } from "@/components/TopNav";
import { OnboardingForm } from "./OnboardingForm";

async function OnboardingGate() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.username) {
    redirect("/dashboard");
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8">
      <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-zinc-950">
        Set up your SpendPort card
      </h1>
      <p className="mt-2 mb-6 text-sm leading-relaxed text-zinc-600">
        Claim your personal handle and choose your virtual Mastercard tier.
      </p>
      <OnboardingForm />
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <TopNav />
      <main className="mx-auto max-w-[540px] px-4 py-12">
        <Suspense
          fallback={
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
              Loading your account…
            </div>
          }
        >
          <OnboardingGate />
        </Suspense>
      </main>
    </div>
  );
}
