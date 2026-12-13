import { Libre_Caslon_Display, Libre_Franklin } from "next/font/google";

/** Caslon is a London type foundry's face, long used for legal and institutional print. */
export const serif = Libre_Caslon_Display({ weight: "400", subsets: ["latin"], variable: "--font-serif", display: "swap" });
export const sans = Libre_Franklin({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
