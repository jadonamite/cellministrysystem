import type { Variants, Transition } from "framer-motion";

/**
 * Shared motion vocabulary so the whole app moves with one physics. Tune here,
 * not per-component. Framer Motion already honours `prefers-reduced-motion`
 * globally via <MotionConfig reducedMotion="user"> in the layout.
 */

// Long eased glides instead of springs: things settle into place, they do not bounce or snap.
const glide = [0.16, 1, 0.3, 1] as const;
export const spring: Transition = { type: "tween", ease: glide, duration: 0.6 };
export const softSpring: Transition = { type: "tween", ease: glide, duration: 0.8 };
/** The nav pill sliding from one item to the next. */
export const glideTo: Transition = { type: "tween", ease: glide, duration: 0.7 };
export const snappy: Transition = { type: "tween", ease: glide, duration: 0.45 };

/** Fade + rise — the default entrance for cards and rows. */
export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: spring },
};

/** Parent that staggers its children's entrances. */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } },
};

/** Dialog step transitions (progressive call flow). Direction via custom prop. */
export const stepVariants: Variants = {
  enter: { opacity: 0, x: 24 },
  center: { opacity: 1, x: 0, transition: spring },
  exit: { opacity: 0, x: -24, transition: { duration: 0.25, ease: [0.4, 0, 0.7, 0.2] } },
};

/** Page-level route transition. */
export const pageVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { ...softSpring, staggerChildren: 0.05 } },
};
