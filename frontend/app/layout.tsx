import type { Metadata } from "next";
import { A11yProvider } from "./providers";
import "./globals.css";

import type { Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "Tournament Companion | FIFA World Cup 2026",
  description: "Real-time multilingual translation, hyper-local navigation, and smart egress transit synchronization for volunteers and fans at the FIFA World Cup 2026.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" id="tournament-companion-root">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <A11yProvider>
          <div className="glowing-bg" aria-hidden="true" />
          {children}
        </A11yProvider>
      </body>
    </html>
  );
}
