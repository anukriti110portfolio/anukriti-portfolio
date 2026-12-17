import type { Metadata } from "next";
import { Caveat, Fraunces, Inter, IBM_Plex_Mono, Noto_Serif_Devanagari } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { DEFAULT_THEME, THEME_STORAGE_KEY } from "@/lib/themes";
import { siteConfig, siteUrl } from "@/lib/site";
import "./globals.css";

// The theme switcher is gone: forget any theme a visitor picked earlier so everyone sees the default.
const themeScript = `(function(){try{localStorage.removeItem("${THEME_STORAGE_KEY}");}catch(e){}})();`;

const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  axes: ["opsz"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-caveat",
});

const notoDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: `${siteConfig.name} — ${siteConfig.role}`,
    template: `%s — ${siteConfig.name}`,
  },
  description:
    "Portfolio of Anukriti Tripathi, a designer working across digital and physical products.",
  openGraph: {
    siteName: siteConfig.name,
    type: "website",
    url: siteUrl.toString(),
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${fraunces.variable} ${inter.variable} ${plexMono.variable} ${notoDevanagari.variable} ${caveat.variable}`}
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <Header />
        <div id="content">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
