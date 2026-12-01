import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import badge from "@/public/images/blw-badge.png";
import { GoldDot } from "@/components/site/front/GoldDot";
import { PillLink } from "@/components/ui/kit/PillButton";

export const metadata: Metadata = { title: "Page not found · BLWZONEG", robots: { index: false } };

// The 404: the frame, an outline 404, one line and two ways back.
export default function NotFound() {
  return (
    <main className="lost bg-frame text-sidebar-foreground flex min-h-svh flex-col items-center justify-center gap-8 px-4 py-16 text-center">
      <Image src={badge} alt="" width={56} height={56} className="size-14 rounded-full" />
      <p className="lost-figure" aria-hidden>404</p>
      <div className="space-y-2">
        <h1 className="display text-[1.75rem] sm:text-[2.125rem]">This page isn&apos;t here</h1>
        <p className="text-sidebar-foreground/72 mx-auto max-w-[30ch] text-[0.9375rem]">
          The link may be old, or the address has a typo in it.
        </p>
      </div>
      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <PillLink href="/dashboard" mark={<GoldDot />}>Open Cell Ministry</PillLink>
        <Link href="/" className="text-sidebar-foreground/72 hover:text-sidebar-foreground inline-flex min-h-11 items-center px-4 text-[0.9375rem] underline-offset-4 hover:underline">
          BLWZONEG home
        </Link>
      </div>
    </main>
  );
}
