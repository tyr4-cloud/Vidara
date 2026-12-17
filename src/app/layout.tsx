import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import { GlobalAds } from "@/components/Ads";
import { THEME_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Vidara",
  description: "Tonton dan bagikan video",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen overflow-x-hidden">
        <div className="flex min-h-screen">
          <Suspense>
            <Sidebar />
          </Suspense>
          <div className="flex min-w-0 flex-1 flex-col">
            <Header />
            <main className="flex min-w-0 flex-1 flex-col gap-5 px-3 pb-24 pt-4 sm:px-6 lg:pb-6">
              {children}
              <Footer />
            </main>
          </div>
        </div>
        <CookieBanner />
        <GlobalAds />
      </body>
    </html>
  );
}
