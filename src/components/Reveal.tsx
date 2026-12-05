import type { ReactNode } from "react";
import * as m from "motion/react-m";
import { dur, rise, settle } from "../motion";

/** Content develops into view once: opacity and a 12px rise. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <m.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: rise }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: dur.reveal, ease: settle, delay }}
    >
      {children}
    </m.div>
  );
}
