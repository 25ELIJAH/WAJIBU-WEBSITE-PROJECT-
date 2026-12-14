import type { Metadata, Viewport } from "next";
import Interactions from "@/components/Interactions";
import { SITE_URL } from "@/lib/site";
import { sans, serif } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "WAJIBU",
  // Set on Vercel only if Search Console is verified with its HTML tag instead of a DNS record.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#072B1E" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${serif.variable} ${sans.variable}`}>
      <body style={{ margin: 0 }}>
        {children}
        <Interactions />
      </body>
    </html>
  );
}
