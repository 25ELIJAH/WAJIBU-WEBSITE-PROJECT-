import type { Metadata } from "next";
import Footer from "@/components/site/Footer";
import JsonLd, { ORGANISATION, WEBSITE } from "@/components/site/JsonLd";
import Header from "@/components/site/Header";
import Motion from "@/components/site/Motion";
import "./site.css";

// Next fills the share title and description from each page's own.
export const metadata: Metadata = {
  openGraph: { siteName: "WAJIBU", locale: "en_GB", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <a href="#main" className="skip">
        Skip to content
      </a>
      <JsonLd data={ORGANISATION} />
      <JsonLd data={WEBSITE} />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <Motion />
    </div>
  );
}
