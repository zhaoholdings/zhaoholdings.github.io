import { useEffect, useState } from "react";
import * as m from "motion/react-m";
import { useMotionValue, useSpring } from "motion/react";

/**
 * A faint warm glow that follows the cursor, like a darkroom safelight carried
 * across the room. Desktop with a mouse only; nothing renders on touch.
 */
export function Safelight() {
  const [on, setOn] = useState(false);
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  // Critically damped: it trails the cursor softly and never overshoots.
  const sx = useSpring(x, { stiffness: 120, damping: 26, mass: 1 });
  const sy = useSpring(y, { stiffness: 120, damping: 26, mass: 1 });

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;
    setOn(true);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);

  if (!on) return null;
  return <m.div aria-hidden className="safelight" style={{ x: sx, y: sy }} />;
}
