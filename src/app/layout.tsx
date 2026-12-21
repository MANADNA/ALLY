import type { Metadata } from "next";
import { APP_NAME } from "@/config/app";
import { IBM_Plex_Mono, Instrument_Serif, Plus_Jakarta_Sans, Vina_Sans } from "next/font/google";
import "./globals.css";
import { AccountBar } from "@/components/AccountBar";
import { SiteFooter } from "@/components/layout/SiteFooter";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

/* Style « Lagon » : italique pour un ou deux mots chaleureux, machine à écrire pour les étiquettes,
   lettres condensées pour les grands chiffres uniquement. */
const serif = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });
const display = Vina_Sans({ variable: "--font-vina", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Paiement solidaire : chaque vente soutient une association.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${jakarta.variable} ${serif.variable} ${mono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AccountBar />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
