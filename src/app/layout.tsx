import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SpendPort — Get paid in crypto onto one virtual USD Mastercard",
  description:
    "Receive Tron USDT, Base, Arbitrum, Polygon USDC, or Solana tokens onto one reusable virtual USD Mastercard on Solana.",
  icons: {
    icon: [
      { url: "/logos/favicon.svg", type: "image/svg+xml" },
      { url: "/logos/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      {
        url: "/logos/apple-touch-icon-180.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F9F9F9] text-[#0A0A0A] flex flex-col">
        {children}
      </body>
    </html>
  );
}
