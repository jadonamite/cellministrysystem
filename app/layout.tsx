import type { Metadata, Viewport } from "next";
import { Archivo, Geist_Mono, Outfit, Public_Sans } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import "@/components/ui/kit/pill-button.css";
import "@/components/ui/kit/select-menu.css";

// Downloaded at build time and served from this site.
const sans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const show = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
// The overview dashboard's face; on the root so its pop-ups, which render outside it, use it too.
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["300", "400", "500", "600"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Cell Ministry",
  description:
    "Every believer in a cell, every cell growing. The home of the cell ministry across our zones.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#070B24" },
    { media: "(prefers-color-scheme: dark)", color: "#1B1E27" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${show.variable} ${outfit.variable} ${geistMono.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
