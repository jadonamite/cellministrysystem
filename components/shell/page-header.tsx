import Link from "next/link";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";

interface Props {
  title: string;
  subtitle?: string;
  /** small uppercase line above the title — where the page sits in the tree */
  eyebrow?: string;
  /** handwritten aside, used sparingly for the human note on a page */
  aside?: string;
  children?: React.ReactNode; // extra chips/actions on the right
}

export function PageHeader({ title, subtitle, eyebrow, aside, children }: Props) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid min-w-0 gap-2">
        {eyebrow && <p className="text-[0.8125rem] text-label-2">{eyebrow}</p>}
        <h1 className="display text-[clamp(1.75rem,3.4vw,2.125rem)]">{title}</h1>
        {subtitle && (
          <p className="text-[0.8125rem] text-label-2">{subtitle}</p>
        )}
        {aside && (
          <p className="text-[0.9375rem] text-band">{aside}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex size-11 items-center justify-center rounded-full border border-border bg-card text-label-2 transition-colors hover:text-foreground md:hidden"
        >
          <Icon name="settings" className="size-5" />
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
