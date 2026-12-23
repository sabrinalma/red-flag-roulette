import type { Metadata, Viewport } from "next";
import { EmberBackground } from "@/components/EmberBackground";
import { SpicyMusicPlayer } from "@/components/SpicyMusicPlayer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Red Flag Roulette | Spicy Party Game",
  description:
    "Everyone anonymously confesses their most toxic dating trait—nobody knows it's you (until the reveal).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0506",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased selection:bg-crimson/40 selection:text-white">
        <EmberBackground />
        <SpicyMusicPlayer />
        <main className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-4 py-6">
          <div className="flex flex-1 flex-col">{children}</div>
          <footer className="mt-6 pt-2 text-center text-xs text-rose-200/50">
            Made with ♥️ by Sabrina Ma
          </footer>
        </main>
      </body>
    </html>
  );
}
