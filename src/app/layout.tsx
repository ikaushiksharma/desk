import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Sans } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  title: "Desk · Career workspace",
  icons: { icon: "/desk.svg" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`dark antialiased ${dmSans.variable} ${GeistMono.variable}`}
      lang="en"
      dir="ltr"
    >
      <body>{children}</body>
    </html>
  );
}
