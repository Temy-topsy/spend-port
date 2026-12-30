import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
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

  return <OnboardingForm />;
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9F9F9] px-5 py-12">
          <div className="mx-auto max-w-[440px] space-y-4">
            <div className="h-10 w-52 rounded-[10px] bg-[#E6E7EE]" />
            <div className="h-14 w-full rounded-[10px] bg-[#E6E7EE]" />
          </div>
        </div>
      }
    >
      <OnboardingGate />
    </Suspense>
  );
}
