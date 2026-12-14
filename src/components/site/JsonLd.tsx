import { SITE_URL } from "@/lib/site";
import { EMAIL, PHONE } from "./contact-details";

/** Structured data tells search engines what a page is about in a form they read directly. */
export default function JsonLd({ data }: { data: object }) {
  // "<" is escaped so that no text can close the script tag early.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export const ORGANISATION = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": `${SITE_URL}/#organisation`,
  name: "WAJIBU",
  legalName: "WAJIBU LTD",
  url: SITE_URL,
  logo: `${SITE_URL}/images/wajibu_logo.jpeg`,
  image: `${SITE_URL}/images/london/westminster.jpg`,
  description: "ESG and social responsibility compliance advisory for UK regulated businesses.",
  email: EMAIL,
  telephone: PHONE,
  address: { "@type": "PostalAddress", streetAddress: "66 Paul Street", addressLocality: "London", postalCode: "EC2A 4NA", addressCountry: "GB" },
  areaServed: [{ "@type": "City", name: "London" }, { "@type": "Country", name: "United Kingdom" }],
  openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "18:00" },
  identifier: { "@type": "PropertyValue", name: "Companies House number", value: "17247586" },
  knowsAbout: ["ESG compliance", "FCA Consumer Duty", "Anti-Greenwashing Rule", "Modern Slavery Act", "CSRD", "Sustainability reporting"],
};

export const WEBSITE = { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "WAJIBU", url: SITE_URL, inLanguage: "en-GB", publisher: { "@id": `${SITE_URL}/#organisation` } };

/** The path to a page, for the trail shown under a search result. */
export const trail = (...steps: [name: string, path: string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"], ...steps].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
});
