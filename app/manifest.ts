import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cremeria Vienna Προμήθειες",
    short_name: "Προμήθειες",
    description: "Διαχείριση προμηθευτών και υλικών",
    lang: "el",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#B7A69F",
    theme_color: "#102F68",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Λίστα αγορών", url: "/cart" },
      { name: "Σήμερα παραδίδουν", url: "/today" },
    ],
  };
}
