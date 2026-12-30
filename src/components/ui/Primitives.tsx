import type { ButtonHTMLAttributes, ReactNode } from "react";

interface BrandLogoProps {
  variant?: "on-light" | "on-dark" | "white-on-blue";
  height?: number;
  className?: string;
}

const LOGO_SRC: Record<NonNullable<BrandLogoProps["variant"]>, string> = {
  "on-light": "/logos/logo-on-light.svg",
  "on-dark": "/logos/logo-on-dark.svg",
  "white-on-blue": "/logos/logo-white-on-blue.svg",
};

export function BrandLogo({
  variant = "on-light",
  height = 28,
  className = "",
}: BrandLogoProps) {
  return (
    <img
      src={LOGO_SRC[variant]}
      alt="SpendPort"
      height={height}
      style={{ height: `${height}px`, width: "auto" }}
      className={`block select-none ${className}`}
    />
  );
}

export type StatusTone =
  | "active"
  | "received"
  | "pending"
  | "frozen"
  | "declined"
  | "closed"
  | "sandbox";

interface StatusLabelProps {
  tone: StatusTone;
  children: ReactNode;
}

const STATUS_STYLES: Record<StatusTone, string> = {
  active: "bg-[#ECEDFF] text-[#343BD6]",
  received: "bg-[#ECEDFF] text-[#343BD6]",
  pending: "bg-[#FFF3DC] text-[#8A4B00]",
  frozen: "bg-[#FFF3DC] text-[#8A4B00]",
  declined: "bg-[#FDECEE] text-[#B4232F]",
  closed: "bg-[#F1F1F5] text-[#5B5D6B]",
  sandbox: "bg-transparent text-[#5B5D6B] border border-[#CFD0DA] font-normal",
};

export function StatusLabel({ tone, children }: StatusLabelProps) {
  return (
    <span
      className={`inline-flex h-[26px] items-center gap-1.5 rounded-[6px] px-[9px] text-[14px] font-semibold leading-none whitespace-nowrap ${STATUS_STYLES[tone]}`}
    >
      {children}
    </span>
  );
}

export type ButtonVariant = "primary" | "secondary" | "dark" | "danger" | "text";

interface SpButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  compact?: boolean;
}

const BUTTON_CLASSES: Record<ButtonVariant, string> = {
  primary: "sp-btn-primary",
  secondary: "sp-btn-secondary",
  dark: "sp-btn-dark",
  danger: "sp-btn-danger",
  text: "sp-btn-text",
};

export function SpButton({
  variant = "primary",
  compact = false,
  className = "",
  type = "button",
  ...rest
}: SpButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap px-5 text-[16px] leading-[1.2] ${
        compact ? "min-h-[44px] px-3.5 text-[15px]" : "min-h-[48px]"
      } ${BUTTON_CLASSES[variant]} ${className}`}
      {...rest}
    />
  );
}
