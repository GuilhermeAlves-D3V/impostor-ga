import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { AppHeader } from "@/components/AppHeader";
import { PwaProvider } from "@/components/PwaManager";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--ga-font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--ga-font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--ga-font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Impostor · GA",
  description:
    "Jogo de dedução social multiplayer em tempo real no telemóvel. Cria uma sala, dá pistas e descobre o Impostor.",
  applicationName: "Impostor · GA",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Impostor",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090B",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('ga-impostor-theme');
    var mode = saved === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt"
      data-theme="dark"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh flex flex-col">
        <ThemeProvider>
          <PwaProvider>
            <AuthProvider>
              <AppHeader />
              <main className="w-full max-w-[540px] mx-auto px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex-1 flex flex-col">
                {children}
              </main>
            </AuthProvider>
          </PwaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
