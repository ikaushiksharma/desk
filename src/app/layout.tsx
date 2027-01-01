import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Desk · Career workspace",
  icons: { icon: "/desk.svg" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`dark antialiased ${GeistSans.variable} ${GeistMono.variable}`}
      lang="en"
      dir="ltr"
    >
      <body>{children}</body>
    </html>
  );
}
