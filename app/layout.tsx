import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://on-point-news-7lei.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "On Point News | The News. Straight to the Point.",
    template: "%s | On Point News",
  },
  description: "Independent reporting and clear context across the stories shaping our world.",
  applicationName: "On Point News",
  icons: { icon: "/icon.svg" },
  alternates: { canonical: "/" },
  verification: {
    google: "Wn6owf2dTRic_5VnGf9fxrnVqoCm0MMc3f82yZWUU5I",
    other: {
      "msvalidate.01": "6699FBB02B69F149FE4A420F31630369",
    },
  },
  openGraph: {
    type: "website",
    siteName: "On Point News",
    title: "On Point News | The News. Straight to the Point.",
    description: "Independent reporting and clear context across the stories shaping our world.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "On Point News | The News. Straight to the Point.",
    description: "Independent reporting and clear context across the stories shaping our world.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><a className="skip-to-content" href="#main-content">Skip to content</a><div id="main-content" tabIndex={-1}>{children}</div></body></html>;
}
