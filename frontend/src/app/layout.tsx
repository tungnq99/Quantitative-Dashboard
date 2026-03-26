import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "QuantDash — Multi-Asset Quant Dashboard",
  description:
    "Real-time quantitative financial dashboard aggregating Crypto, Precious Metals and US Indices with algorithmic trading signals and anomaly detection.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable}`}>
      <body className="h-screen bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
