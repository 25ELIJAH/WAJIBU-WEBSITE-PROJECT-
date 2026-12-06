import type { Metadata, Viewport } from "next";
import { NAV_GLASS } from "./nav-glass";
import { INNER_HERO } from "./inner-hero";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.wajibu.co.uk"),
  icons: { icon: "/facicon.ico", shortcut: "/facicon.ico" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A3D2A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <style dangerouslySetInnerHTML={{ __html: NAV_GLASS + INNER_HERO }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
