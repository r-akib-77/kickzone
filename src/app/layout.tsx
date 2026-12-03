import type { Metadata } from "next";
import { Archivo, Archivo_Black, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import { KICKZONE } from "@/config/kickzone";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});
const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const description =
  "Book your 90-minute football session at Kick-Zone, Mirpur 12, Dhaka. Call or WhatsApp 01973-613818 to confirm availability.";

export const metadata: Metadata = {
  metadataBase: new URL(KICKZONE.siteUrl),
  title: "Kick-Zone | Outdoor Football Turf — Mirpur 12, Dhaka",
  description,
  icons: {
    icon: "/kickzone-logo.jpg",
  },
  openGraph: {
    type: "website",
    locale: "en_BD",
    url: "/",
    siteName: "Kick-Zone",
    title: "Kick-Zone | Outdoor Football Turf — Mirpur 12, Dhaka",
    description,
    images: [
      {
        url: "/venue-4.jpg",
        width: 1200,
        height: 630,
        alt: "Kick-Zone outdoor football turf under floodlights",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kick-Zone | Outdoor Football Turf — Mirpur 12, Dhaka",
    description,
    images: ["/venue-4.jpg"],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SportsActivityLocation",
  name: KICKZONE.businessName,
  description,
  url: KICKZONE.siteUrl,
  telephone: KICKZONE.phone.telHref.replace("tel:", ""),
  image: [`${KICKZONE.siteUrl}/venue-4.jpg`],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Block-M, Plot-7, Eastern Housing Phase-2, Pallabi",
    addressLocality: "Mirpur-12, Dhaka",
    addressCountry: "BD",
  },
  sameAs: [KICKZONE.socials.facebook, KICKZONE.socials.instagram],
  priceRange: "৳2,500–৳4,000",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${archivoBlack.variable} ${inter.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="min-h-screen bg-[#080A0B] text-white antialiased">
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFloat />
      </body>
    </html>
  );
}
