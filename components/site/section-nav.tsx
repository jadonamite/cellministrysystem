import Link from "next/link";
import { PillLink } from "@/components/ui/kit/PillButton";
import { Wordmark } from "./cell-mark";

/** The bar along the bottom of the hero: the wordmark, and sign in. */
export function HeroNav() {
  return (
    <nav
      aria-label="Site"
      className="flex items-center justify-between gap-4 px-4 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-10 sm:pb-10"
    >
      <Link href="/" aria-label="BLWZONEG home" className="inline-flex min-h-11 items-center">
        <Wordmark />
      </Link>
      <PillLink href="/login" variant="glass" className="pill-lg" style={{ ["--pill-fg" as string]: "#fff" }}>Sign in</PillLink>
    </nav>
  );
}
