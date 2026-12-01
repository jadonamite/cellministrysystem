"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "@/components/icons";
import { fadeInUp, staggerContainer } from "@/lib/motion";

export interface Stat {
  label: string;
  value: string;
  hint: string;
  icon: "reached" | "called" | "messaged" | "connect" | "followup";
  /** weekly series rendered as a mini bar sparkline */
  spark?: number[];
  /** hero card — solid lavender */
  hero?: boolean;
  /** the one figure on the screen that needs a human to act — gold, once */
  gold?: boolean;
  /** hint tone */
  trend?: "up" | "down";
}

const ICONS: Record<Stat["icon"], IconName> = {
  reached: "teams",
  called: "call",
  messaged: "message",
  connect: "phone-outgoing",
  followup: "followups",
};

// One quiet strip: label, figure, hint, hairlines between. The headline figure is stage blue,
// the one figure that needs a person to act is gold.
export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <motion.dl
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-border bg-border lg:grid-cols-5"
    >
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          variants={fadeInUp}
          className={cn("flex flex-col gap-3 bg-card p-4 sm:p-6", i === stats.length - 1 && stats.length % 2 === 1 && "col-span-2 lg:col-span-1")}
        >
          <dt className="flex items-center justify-between gap-3 text-[0.8125rem] text-label-2">
            {s.label}
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", s.gold ? "bg-gold-soft text-[#7A5600] dark:text-gold" : "bg-muted text-label-2")}>
              <Icon name={ICONS[s.icon]} className="size-4" />
            </span>
          </dt>
          <dd className="grid gap-1">
            <span className={cn("text-[1.75rem] sm:text-[2.125rem] leading-none font-semibold tracking-tight tabular-nums", s.hero ? "text-band" : s.gold ? "text-[#7A5600] dark:text-gold" : "text-foreground")}>
              {s.value}
            </span>
            <span className={cn("text-[0.8125rem]", s.trend === "down" ? "text-destructive" : s.trend === "up" ? "text-band" : "text-label-2")}>
              {s.hint}
            </span>
          </dd>
        </motion.div>
      ))}
    </motion.dl>
  );
}
