import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WireLens — Understand the data behind every byte.",
  description:
    "Browser-based serial data analysis toolkit: HEX analyzer, byte inspector, pattern detection, stream visualizer, capture comparison, decoder and checksum calculator. 100% client-side.",
};

export const viewport: Viewport = {
  themeColor: "#0a0d12",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
