import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { Backdrop } from "@/components/ui/backdrop";
import { TabBar } from "@/components/ui/tab-bar";
import { LocaleProvider } from "@/i18n/client";
import { LOCALES } from "@/i18n/locale";
import { getLocale, getT } from "@/i18n/server";
import "../globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// iPhone launch screens made by scripts/generate-icons.mjs (keep the two lists in step).
// [css width, css height, pixel ratio]
const SPLASH_SCREENS = [
  [440, 956, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3], [390, 844, 3], [375, 812, 3], [414, 896, 2],
] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { ...metadata, description: (await getT()).titles.description };
}

const metadata: Metadata = {
  title: "Morph",
  // Opened from the home screen: full screen, content running under the status bar.
  appleWebApp: {
    capable: true,
    title: "Morph",
    statusBarStyle: "default",
    startupImage: SPLASH_SCREENS.map(([w, h, dpr]) => ({
      url: `/splash/${w * dpr}x${h * dpr}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)`,
    })),
  },
};

export const viewport: Viewport = {
  themeColor: "#f2f3f6",
  viewportFit: "cover",
};

// Every page exists once per interface language; the proxy picks which one to serve.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${jakarta.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LocaleProvider locale={locale}>
        <Backdrop />
        {/* Behind the status bar when installed, so pages scroll under it cleanly. */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[env(safe-area-inset-top)] bg-ground/80 backdrop-blur-xl" />
        {children}
        {/* Reads the URL, so it streams in after the page shell. */}
        <Suspense fallback={null}>
          <TabBar />
        </Suspense>
        </LocaleProvider>
      </body>
    </html>
  );
}
