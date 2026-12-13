import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/site";
import { sans, serif } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: { icon: "/facicon.ico", shortcut: "/facicon.ico" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#072B1E" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
