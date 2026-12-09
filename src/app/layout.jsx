import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { GoogleAuthModal } from "@/components/google-auth-modal";
import { PwaBridge } from "@/components/pwa-bridge";
export const metadata = {
    title: "Indica — Search in your language | AI Indic Voice Assistant",
    description: "An evidence-led, ultra-fast multilingual Indian voice and search assistant powered by Groq, Tavily, and ElevenLabs.",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "Indica AI",
    },
};
export const viewport = {
    themeColor: "#0b252a",
};
export default function RootLayout({ children }) {
    return (<html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
        <link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@700;800;900&family=Righteous&family=Syne:wght@700;800;900&family=Space+Grotesk:wght@600;700&family=Outfit:wght@700;800;900&family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" rel="stylesheet"/>
        <link rel="manifest" href="/manifest.webmanifest"/>
        <meta name="theme-color" content="#0b252a"/>
        <link rel="icon" href="/icon.svg?v=3" type="image/svg+xml"/>
        <link rel="icon" href="/indica-icon.png?v=3" type="image/png" sizes="512x512"/>
        <link rel="apple-touch-icon" href="/indica-icon.png?v=3"/>
      </head>
      <body>
        <AuthProvider>
          <PwaBridge />
          {children}
          <GoogleAuthModal />
        </AuthProvider>
      </body>
    </html>);
}
