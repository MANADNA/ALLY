import type { Metadata } from "next";
import { APP_NAME } from "@/config/app";
import { Caveat, Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import { AccountBar } from "@/components/AccountBar";
import { SiteFooter } from "@/components/layout/SiteFooter";

/* Style « Commerce de quartier » : Inter pour lire, Inter Tight pour les titres,
   Caveat pour quelques notes manuscrites. */
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["600", "700", "800"] });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Paiement solidaire : chaque vente soutient une association.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${interTight.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AccountBar />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
