import * as m from "motion/react-m";
import { dur, settle } from "../motion";

/**
 * A large section heading whose words slide up from behind a mask, one after
 * another, the first time it scrolls into view.
 */
export function MaskHeading({ id, children }: { id: string; children: string }) {
  const words = children.split(" ");
  return (
    <m.h2
      id={id}
      className="heading"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
    >
      {words.map((w, i) => (
        <span key={i} className="mask">
          <m.span
            data-reveal
            className="inline-block"
            variants={{ hidden: { y: "105%" }, shown: { y: "0%" } }}
            transition={{ duration: dur.reveal * 1.3, ease: settle, delay: i * 0.09 }}
          >
            {w}
          </m.span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </m.h2>
  );
}
