import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { getUiLocale } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: { default: "OpenLibrary — L'accès libre à la connaissance", template: "%s · OpenLibrary" },
  description:
    "Bibliothèque académique avec lecteur PDF intégré et traduction à la demande : ouvrez un document dans sa langue originale, puis choisissez la langue dans laquelle le comprendre.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/**
 * Serif d'affichage, reserve aux grands titres. Le corps de texte reste en
 * sans-serif : un document academique se lit mieux ainsi, et le contraste
 * entre les deux donne son caractere a la page d'accueil.
 */
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  // Le theme Tailwind lit cette variable et y ajoute ses polices de repli.
  variable: "--font-display-src",
  display: "swap",
});

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getUiLocale();
  return (
    <html lang={locale} className={`h-full ${display.variable}`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
