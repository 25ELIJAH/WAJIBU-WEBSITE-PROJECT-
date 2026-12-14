import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WAJIBU",
    short_name: "WAJIBU",
    description: "ESG compliance advisory, London",
    start_url: "/",
    display: "browser",
    background_color: "#F8F5F0",
    theme_color: "#072B1E",
    icons: [{ src: "/icon.png", sizes: "192x192", type: "image/png" }],
  };
}
