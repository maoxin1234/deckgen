import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { googleFontsHref } from "@/lib/deck/themes";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/useAuth";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DeckGen — AI presentation maker",
  description:
    "Open-source AI presentation generator. Turn a prompt into an editable, exportable slide deck. A self-hostable Gamma alternative.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full`}>
      <head>
        {/* Preload every slide-theme font family so theme swaps are instant. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={googleFontsHref()} />
      </head>
      <body className="min-h-full">
        <I18nProvider>
          <AuthProvider>{children}</AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
