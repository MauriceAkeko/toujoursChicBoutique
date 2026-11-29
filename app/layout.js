import { Cormorant_Garamond, Hanken_Grotesk } from "next/font/google";
import boutique from "@/data/boutique.json";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const body = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || boutique.url;
const title = `${boutique.nom} | Vêtements pour femmes à Abidjan`;

export const metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description: boutique.description,
  keywords: [
    "boutique en ligne Abidjan",
    "vêtements femme Abidjan",
    "robes femme Côte d'Ivoire",
    "mode femme Abidjan",
    "Toujours Chic",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title,
    description: boutique.description,
    url: "/",
    siteName: boutique.nom,
    locale: "fr_CI",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `Logo ${boutique.nom}` }],
  },
  twitter: { card: "summary_large_image", title, description: boutique.description, images: ["/og.png"] },
  icons: { icon: "/icon.png", apple: "/icon.png" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#5a1b3b",
};

export default function RootLayout({ children }) {
  // JSON-LD : on échappe "<" pour qu'aucune donnée ne puisse fermer la balise script.
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: boutique.nom,
    description: boutique.description,
    url: siteUrl,
    telephone: boutique.telephoneLien,
    image: `${siteUrl}/og.png`,
    areaServed: "Abidjan",
    address: { "@type": "PostalAddress", addressLocality: "Abidjan", addressCountry: "CI" },
    openingHours: "Mo-Su 00:00-23:59",
  }).replace(/</g, "\\u003c");

  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#contenu">Aller au contenu</a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </body>
    </html>
  );
}