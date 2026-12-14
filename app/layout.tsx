import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";

import "./globals.css";
import PublicOnly from "@/components/PublicOnly";
import Header from "@/components/header/page";
import CookieConsentBanner from "@/components/footer/cookieConsentBanner";
import Footer from "@/components/footer/page";

const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID!;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  preload: false,
  subsets: ["latin"],
});

export const metadata: Metadata = {
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  metadataBase: new URL("https://www.floremoval.com"),
  title: "FloRemoval Ireland",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IE">
      <head>
        {/* Google Consent Mode v2 */}
        <Script id="consent-default" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];

            function gtag(){dataLayer.push(arguments);}

            gtag('consent', 'default', {
              ad_storage: 'denied',
              ad_user_data: 'denied',
              ad_personalization: 'denied',
              analytics_storage: 'denied'
            });
          `}
        </Script>
      </head>

      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PublicOnly>
          {/* Google Ads Global Tag */}
          <Script
            id="google-tag"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
          />

          {/* Initialize Google Tag */}
          <Script id="google-tag-init" strategy="afterInteractive">
            {`
            window.dataLayer = window.dataLayer || [];

            function gtag(){dataLayer.push(arguments);}

            gtag('js', new Date());

            gtag('config', '${GOOGLE_ADS_ID}');
          `}
          </Script>
          <Header />

          <CookieConsentBanner />
        </PublicOnly>

        <main className="px-4 md:px-10">{children}</main>

        <PublicOnly>
          <Footer />
        </PublicOnly>
      </body>
    </html>
  );
}
