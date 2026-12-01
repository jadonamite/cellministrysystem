import { CookieIcon, ScrollIcon, ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr";
import { PillLink } from "@/components/ui/kit/PillButton";
import { FitWord } from "./front/FitWord";
import { GoldDot } from "./front/GoldDot";
import { VENUE } from "@/lib/site-content";
import "./front/footer.css";

const LINKS = [
  { href: "/terms", label: "Terms and conditions", Icon: ScrollIcon },
  { href: "/privacy", label: "Privacy policy", Icon: ShieldCheckIcon },
  { href: "/cookies", label: "Cookie policy", Icon: CookieIcon },
];

// The landing page closes on an invitation and the zone's name edge to edge; other pages get the legal row only.
export function SiteFooter({ landing = false }: { landing?: boolean }) {
  return (
    <footer className="site-footer" data-landing={landing}>
      {landing && (
        <div className="footer-close">
          <p className="footer-question">Come worship with us this Sunday.</p>
          <div className="footer-actions">
            <PillLink href={VENUE.mapsUrl} target="_blank" rel="noreferrer" mark={<GoldDot />}>Get directions</PillLink>
            <a className="footer-signin" href="/login">Cell leaders: sign in</a>
          </div>
        </div>
      )}
      <div className="footer-row">
        <p className="footer-legal">BLW Campus Ministry, Zone G, FUTA Akure</p>
        <nav aria-label="Legal">
          {LINKS.map(({ href, label, Icon }) => (
            <a key={href} href={href} aria-label={label} title={label} className="footer-icon">
              <Icon weight="fill" size={20} aria-hidden="true" />
            </a>
          ))}
        </nav>
      </div>
      {landing && (
        <div className="footer-mark" aria-hidden="true">
          <FitWord className="footer-word" text="Zone G" gutter={0} phoneGutter={0} />
          <svg className="footer-dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" /></svg>
        </div>
      )}
    </footer>
  );
}
