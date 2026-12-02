import "./globals.css";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth";
import {
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Devanagari,
  Noto_Sans_JP,
  Noto_Sans_KR,
  Noto_Sans_Mono,
  Noto_Sans_SC,
  Noto_Sans_TC,
  Noto_Sans_Thai,
} from "next/font/google";
import MobileNav from "@/components/mobile-nav";
import Sidebar from "@/components/sidebar";

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  weight: "variable",
  subsets: ["latin"],
});

const notoSansMono = Noto_Sans_Mono({
  variable: "--font-noto-mono",
  subsets: ["latin"],
});

const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  weight: ["400", "500", "700"],
  preload: false,
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  weight: ["400", "500", "700"],
  preload: false,
});

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  weight: ["400", "500", "700"],
  preload: false,
});

const notoSansKR = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  weight: ["400", "500", "700"],
  preload: false,
});

const notoThai = Noto_Sans_Thai({
  variable: "--font-noto-thai",
  weight: ["400", "500", "700"],
  subsets: ["thai"],
  preload: false,
});

const notoArabic = Noto_Sans_Arabic({
  variable: "--font-noto-arabic",
  weight: ["400", "500", "700"],
  subsets: ["arabic"],
  preload: false,
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  weight: ["400", "500", "700"],
  subsets: ["devanagari"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Account",
  description: "Account management",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireSession();
  //console.log("Session in RootLayout:", session); // Debugging line
  return (
    <html lang="en">
      <body
        className={`${notoSans.variable} ${notoSansMono.variable} ${notoSansTC.variable} ${notoSansSC.variable} ${notoSansJP.variable} ${notoSansKR.variable} ${notoThai.variable} ${notoArabic.variable} ${notoDevanagari.variable} antialiased`}
      >
        <div className="flex min-h-screen">
          <Sidebar name={session?.name} email={session?.email} picture={session?.picture} />

          <div className="flex min-w-0 flex-1 flex-col">
            <MobileNav />

            <main className="flex-1">
              <div className="mx-auto w-full max-w-4xl px-6 py-10 lg:px-8">
                {children}
              </div>
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}