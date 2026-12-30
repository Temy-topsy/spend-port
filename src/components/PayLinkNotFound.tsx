"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo, StatusLabel } from "@/components/ui/Primitives";

interface PayLinkNotFoundProps {
  attemptedUsername: string;
}

export function PayLinkNotFound({ attemptedUsername }: PayLinkNotFoundProps) {
  const router = useRouter();
  const [handle, setHandle] = useState(attemptedUsername);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = handle
      .trim()
      .toLowerCase()
      .replace(/^@/, "")
      .replace(/[^a-z0-9_]/g, "");
    if (!cleaned) return;
    router.push(`/pay/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0A0A0A]">
      <div className="mx-auto flex max-w-[460px] flex-col gap-7 px-5 py-3 pb-10">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="SpendPort home"
            className="inline-flex min-h-[44px] items-center"
          >
            <BrandLogo variant="on-light" height={28} />
          </Link>
          <StatusLabel tone="sandbox">Sandbox</StatusLabel>
        </header>

        <main className="flex flex-col gap-6">
          <div className="-mx-5 h-[210px] overflow-hidden sm:mx-0 sm:rounded-[14px]">
            <img
              src="/images/open-door-flat.jpg"
              alt=""
              className="h-full w-full object-cover object-[66%_60%]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-[30px] font-semibold leading-[1.18] tracking-[-0.022em] text-[#0A0A0A]">
              No one uses this link
            </h1>
            <p className="text-[17px] leading-[1.5] text-[#5B5D6B]">
              There&apos;s no SpendPort card at{" "}
              <strong className="font-semibold text-[#0A0A0A]">
                /pay/{attemptedUsername}
              </strong>
              . Check the spelling, or ask for the link again.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-[15px] font-semibold text-[#0A0A0A]">
              Name on the link
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="username"
                className="h-[52px] rounded-[10px] border border-[#CFD0DA] bg-[#FFFFFF] px-4 text-[17px] font-normal text-[#0A0A0A]"
              />
            </label>

            <button
              type="submit"
              className="sp-btn-primary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
            >
              Find this person
            </button>

            <Link
              href="/"
              className="sp-btn-secondary flex min-h-[52px] w-full items-center justify-center px-5 text-[16px]"
            >
              Go to SpendPort
            </Link>
          </form>
        </main>
      </div>
    </div>
  );
}
