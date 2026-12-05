import type { MetadataRoute } from "next";

// Installing the app ("Add to Home Screen") opens it full screen, like a native app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Morph",
    short_name: "Morph",
    description: "Grammar for real fluency in a new language.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f2f3f6",
    theme_color: "#f2f3f6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
