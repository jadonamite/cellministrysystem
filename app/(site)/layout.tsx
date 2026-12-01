import { Archivo, Public_Sans } from "next/font/google";
import { ConsentBanner } from "@/components/site/consent-banner";
import { MotionRoot } from "@/components/site/motion-root";
import "@/components/ui/kit/pill-button.css";
import "@/components/site/front/front.css";

// Downloaded at build time and served from this site.
const sans = Public_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-public-sans", display: "swap" });
const show = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionRoot>
      <div className={`site-root ${sans.variable} ${show.variable} flex flex-1 flex-col`}>
        <main className="flex-1">{children}</main>
        <ConsentBanner />
      </div>
    </MotionRoot>
  );
}
