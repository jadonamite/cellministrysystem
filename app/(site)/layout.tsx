import { ConsentBanner } from "@/components/site/consent-banner";
import { MotionRoot } from "@/components/site/motion-root";
import "@/components/ui/kit/pill-button.css";
import "@/components/site/front/front.css";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionRoot>
      <div className="site-root flex flex-1 flex-col">
        <main className="flex-1">{children}</main>
        <ConsentBanner />
      </div>
    </MotionRoot>
  );
}
