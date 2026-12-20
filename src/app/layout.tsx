import type { Metadata } from "next";
import { APP_NAME } from "@/config/app";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AccountBar } from "@/components/AccountBar";
import { SiteFooter } from "@/components/layout/SiteFooter";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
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
      className={`${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AccountBar />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
