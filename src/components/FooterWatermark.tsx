import Link from "next/link";
import { BrandLogo } from "@/components/ui/Primitives";

function SpendPortSymbolTile({ variant }: { variant: "solid" | "dashed" }) {
  const isDashed = variant === "dashed";
  const strokeColor = isDashed ? "#C2C5D6" : "#E1E3EC";
  const dashProps = isDashed
    ? { strokeDasharray: "6 7", strokeWidth: 4.5 }
    : { strokeWidth: 9 };
  const innerDashProps = isDashed
    ? { strokeDasharray: "5 6", strokeWidth: 4 }
    : { strokeWidth: 8 };

  return (
    <svg
      width="88"
      height="88"
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="shrink-0 -rotate-12"
    >
      <path
        d="M27 94V43C27 22 42 12 60 12C78 12 93 22 93 43V94"
        stroke={strokeColor}
        strokeLinecap="round"
        {...dashProps}
      />
      <path
        d="M13 76H38C51 76 60 67 60 54V43"
        stroke={strokeColor}
        strokeLinecap="round"
        {...innerDashProps}
      />
      <path
        d="M60 54C60 67 69 76 82 76H107"
        stroke={strokeColor}
        strokeLinecap="round"
        {...innerDashProps}
      />
      {isDashed ? (
        <circle
          cx="60"
          cy="96"
          r="5"
          stroke="#B5BAE6"
          strokeWidth="2.5"
          strokeDasharray="3 3"
        />
      ) : (
        <circle cx="60" cy="96" r="5.5" fill="#C9CEFA" />
      )}
    </svg>
  );
}

export function FooterWatermark() {
  const row1: Array<"dashed" | "solid"> = [
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
  ];
  const row2: Array<"dashed" | "solid"> = [
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
    "solid",
    "dashed",
  ];

  return (
    <footer className="overflow-hidden border-t border-[#E3E4EA] bg-[#FFFFFF]">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10 px-6 pb-8 pt-16 sm:px-12 sm:pt-20">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              aria-label="SpendPort home"
              className="inline-flex min-h-[44px] w-fit items-center"
            >
              <BrandLogo variant="on-light" height={28} />
            </Link>
            <p className="text-[15px] text-[#5B5D6B]">
              Sandbox build. No real money moves.
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium text-[#5B5D6B]">
            <a
              href="#how-it-works"
              className="min-h-[44px] inline-flex items-center text-[#5B5D6B] no-underline hover:text-[#0A0A0A]"
            >
              How it works
            </a>
            <a
              href="#fees"
              className="min-h-[44px] inline-flex items-center text-[#5B5D6B] no-underline hover:text-[#0A0A0A]"
            >
              Fees
            </a>
            <Link
              href="/auth"
              className="min-h-[44px] inline-flex items-center text-[#5B5D6B] no-underline hover:text-[#0A0A0A]"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </div>

      {/* Spenda-inspired 2-row tilted repeating symbol watermark, cropped at bottom */}
      <div className="relative h-[156px] w-full overflow-hidden select-none sm:h-[172px]">
        <div
          aria-hidden="true"
          className="pointer-events-none flex flex-col items-center gap-4 pt-3 opacity-85"
        >
          <div className="flex items-center justify-center gap-9 sm:gap-12">
            {row1.map((v, i) => (
              <SpendPortSymbolTile key={`r1-${i}`} variant={v} />
            ))}
          </div>
          <div className="-ml-16 flex items-center justify-center gap-9 sm:gap-12">
            {row2.map((v, i) => (
              <SpendPortSymbolTile key={`r2-${i}`} variant={v} />
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5">
          <p className="text-center text-[14px] font-medium text-[#5B5D6B]">
            All rights reserved. 2026. SpendPort
          </p>
        </div>
      </div>
    </footer>
  );
}
