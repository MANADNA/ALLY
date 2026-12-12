import type { Metadata } from "next";
import { APP_NAME } from "@/config/app";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AccountBar } from "@/components/AccountBar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Paiement solidaire : chaque vente soutient une association.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AccountBar />
        {children}
      </body>
    </html>
  );
}
