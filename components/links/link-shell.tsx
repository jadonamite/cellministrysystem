import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import badge from "@/public/images/blw-badge.png";
import { StatusProvider } from "@/components/status/status-popup";

// Pages opened from a link, without signing in: a paper card on the frame, the words on the
// left and a service photo on the right. On phones the photo runs across the top.
export function LinkShell({ photo, children }: { photo: StaticImageData; children: React.ReactNode }) {
  return (
    <div className="app-frame flex min-h-svh flex-1 flex-col bg-frame md:items-center md:p-4">
      <div className="flex w-full max-w-[1360px] flex-1 flex-col bg-background md:grid md:min-h-[min(880px,calc(100svh-6rem))] md:grid-cols-2 md:gap-4 md:rounded-[28px] md:p-4 dark:md:bg-background">
        <figure className="relative order-first m-0 h-[30svh] shrink-0 overflow-hidden md:order-last md:h-auto md:min-h-[600px] md:rounded-xl">
          <Image src={photo} alt="" fill priority placeholder="blur" sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[rgb(4_6_26/0.4)] to-transparent to-40% md:hidden" />
        </figure>
        <div className="relative z-10 -mt-8 flex flex-1 flex-col rounded-t-[28px] bg-background px-5 pt-3 pb-8 md:mt-0 md:rounded-none md:px-6 md:pt-2">
          <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-border md:hidden" />
          <Link href="/" className="absolute top-[-22svh] left-4 flex min-h-11 items-center gap-3 text-[#F6EBDE] md:static md:text-foreground" aria-label="BLWZONEG home">
            <Image src={badge} alt="" width={32} height={32} className="size-8 rounded-full" />
            <span className="display text-[0.875rem] tracking-[0.02em]">BLWZONEG</span>
          </Link>
          <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center gap-7 py-6 md:py-10">
            <StatusProvider>{children}</StatusProvider>
          </main>
        </div>
      </div>
    </div>
  );
}

// Shown for a link that is malformed or past its date.
export function LinkGone({ title, line }: { title: string; line: string }) {
  return (
    <div className="grid gap-3 text-center">
      <h1 className="display text-[1.75rem] md:text-[2.125rem]">{title}</h1>
      <p className="text-[0.9375rem] text-label-2">{line}</p>
      <Link href="/" className="mx-auto mt-2 inline-flex min-h-11 items-center px-4 text-[0.9375rem] underline underline-offset-4">
        Visit BLWZONEG
      </Link>
    </div>
  );
}
