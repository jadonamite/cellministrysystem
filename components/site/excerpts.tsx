"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { PillLink } from "@/components/ui/kit/PillButton";
import { GoldDot } from "./front/GoldDot";
import Image from "next/image";
import { EXCERPTS, INSTAGRAM_URL, type ExcerptSet } from "@/lib/site-content";
import { useReducedMotionSafe } from "@/lib/use-reduced-motion";
import { FlyerButton } from "./flyer-button";

// every slide in the media team's carousels is about 1480 x 1600
const SLIDE = { width: 1480, height: 1600 };

/**
 * The media team's designed slides from each service. Each set is a full-screen
 * panel that swings in and lands on the one before it; the last panel points to
 * Instagram for new sets.
 */
export function Excerpts() {
  const reduce = useReducedMotionSafe();
  const panels = [
    ...EXCERPTS.map((set) => ({ key: set.title, tone: "paper" as const, body: <Row set={set} /> })),
    {
      key: "more",
      tone: "midnight" as const,
      body: (
        <div className="flex flex-col items-start gap-6 px-4 sm:px-10">
          <p className="display max-w-[14ch] text-[clamp(2.25rem,5.5vw,4.5rem)] text-[var(--z-cream)]">
            New sets after every service
          </p>
          <PillLink href={INSTAGRAM_URL} target="_blank" rel="noreferrer" mark={<GoldDot />}>
            Follow @globalzoneg
          </PillLink>
        </div>
      ),
    },
  ];
  return (
    <section id="excerpts" className="scroll-mt-4 pt-24 text-ink sm:pt-32">
      <div className="px-4 sm:px-10">
        <p className="text-[0.8125rem] font-semibold tracking-[0.12em] text-ink/70 uppercase">From the service</p>
        <h2 className="display mt-4 max-w-[16ch] text-[clamp(2.75rem,6.5vw,5.25rem)]">
          Recaps and <span className="serif-highlight text-ink">excerpts</span>
        </h2>
      </div>
      <div className="swing-stack mt-12">
        {panels.map((p, i) => (
          <SwingPanel key={p.key} index={i} tone={p.tone} still={reduce}>
            {p.body}
          </SwingPanel>
        ))}
      </div>
    </section>
  );
}

// One full-screen panel: it tilts in from the lower right as it arrives, then holds while the next lands on it.
function SwingPanel({ index, tone, still, children }: { index: number; tone: "paper" | "midnight"; still: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const rotate = useTransform(scrollYProgress, [0, 1], [index === 0 ? 0 : 9, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [index === 0 ? 0 : 80, 0]);
  // The slide row takes touches only once the panel has landed; before that a swipe scrolls the page.
  const land = (v: number) => ref.current?.toggleAttribute("data-landed", still || v >= 0.97);
  useMotionValueEvent(scrollYProgress, "change", land);
  useEffect(() => { land(scrollYProgress.get()); });
  return (
    <div ref={ref} className="swing-slot">
      <motion.div
        style={still ? undefined : { rotate, y }}
        className={`swing-panel swing-${tone}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

function Row({ set }: { set: ExcerptSet }) {
  const reduce = useReducedMotionSafe();
  const list = useRef<HTMLUListElement>(null);

  function page(dir: 1 | -1) {
    const el = list.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-4 px-4 sm:px-10">
        <div>
          <h3 className="text-[1.375rem] leading-tight font-semibold">{set.title}</h3>
          <p className="mt-1 text-[0.9375rem] text-ink/70">
            {set.note} · {set.slides.length} slides
          </p>
        </div>
        <div className="flex gap-2">
          <PageButton label={`Previous ${set.title} slides`} onClick={() => page(-1)} flip />
          <PageButton label={`Next ${set.title} slides`} onClick={() => page(1)} />
        </div>
      </div>
      <ul
        ref={list}
        aria-label={`${set.title} slides`}
        className="mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:scroll-px-10 sm:gap-5 sm:px-10"
      >
        {set.slides.map((src, i) => (
          <li key={src} className="w-[min(72vw,20rem)] shrink-0 snap-start py-4">
            <FlyerButton
              photo={{ src, ...SLIDE }}
              alt={`${set.title}, slide ${i + 1} of ${set.slides.length}`}
              title={`${set.title} slide ${i + 1}`}
              kind="photo"
              className="group block w-full rounded-[22px] focus:outline-none"
            >
              <Image
                src={src}
                alt={`${set.title}, slide ${i + 1} of ${set.slides.length}`}
                {...SLIDE}
                sizes="(min-width: 640px) 20rem, 72vw"
                className="h-auto w-full rounded-[22px] flyer-3d flyer-3d-hover border border-black/[0.08] bg-ink/5"
              />
            </FlyerButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PageButton({ label, onClick, flip }: { label: string; onClick: () => void; flip?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-grid size-11 place-items-center rounded-full border border-ink/15 text-ink transition-colors duration-150 hover:bg-ink/[0.05]"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className={`size-5 ${flip ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
