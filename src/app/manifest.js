export default function manifest() {
  return {
    name: "Indica AI — Multilingual Voice & Search Studio",
    short_name: "Indica AI",
    description:
      "Voice-first multilingual Indian AI desktop companion with hands-free Hay Indica wake, live evidence search, document studio, and personal memory.",
    start_url: "/?autostart=voice",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#faf9f5",
    theme_color: "#0b252a",
    categories: ["productivity", "utilities", "lifestyle"],
    icons: [
      {
        src: "/indica-icon-192.png?v=4",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/indica-icon.png?v=4",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icon.svg?v=4",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
