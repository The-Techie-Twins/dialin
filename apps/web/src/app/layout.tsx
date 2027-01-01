import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "../components/app-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DialIn — Voice-First Project Tracker",
  description:
    "Operational project tracker and REST API workspace for Twilio Conversation Relay voice agents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-[#FAFAFA] text-[#111827] antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
