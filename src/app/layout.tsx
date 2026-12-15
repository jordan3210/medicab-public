import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

// Interface : dessinée par le Braille Institute pour une lisibilité maximale. Titres et chiffres : Bricolage Grotesque.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", display: "swap", adjustFontFallback: false });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });

export const metadata: Metadata = {
  title: "MediCab — Gestion de cabinet médical",
  description: "Patients, agenda, consultations, stock, facturation et rappels",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192" }], apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "MediCab", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#12172b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${atkinson.variable} ${bricolage.variable}`}>
      <body className="antialiased font-sans">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: process.env.NODE_ENV === "production"
              ? `if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}`
              // En développement, les fichiers ne sont pas versionnés : pas de cache hors connexion
              : `if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));caches.keys().then(ks=>ks.forEach(k=>caches.delete(k)))}`,
          }}
        />
      </body>
    </html>
  );
}
