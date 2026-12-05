import { useEffect, useMemo, useRef } from "react";
import { useMotionValue } from "motion/react";
import { Header } from "./components/Header";
import { Opening } from "./components/Opening";
import { Work } from "./components/Work";
import { Currently } from "./components/Currently";
import { Contact } from "./components/Contact";
import { Backdrop } from "./components/Backdrop";
import { Safelight } from "./components/Safelight";
import { FilmStrip } from "./components/FilmStrip";

export function Home() {
  const wordmarkRef = useRef<HTMLAnchorElement>(null);
  // 0 until the opening name has docked into the header, then 1.
  const docked = useMotionValue(0);

  // Cursor position, −1 to 1, shared with the 3D scene. Mouse only.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const pointer = useMemo(() => ({ x: px, y: py }), [px, py]);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x.set((e.clientX / window.innerWidth) * 2 - 1);
      pointer.y.set(-((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [pointer]);

  return (
    <>
      <a
        href="#work"
        className="label sr-only z-20 bg-ink px-4 py-3 text-bone focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        skip to content
      </a>
      <Backdrop pointer={pointer} />
      <Safelight />
      <Header wordmarkRef={wordmarkRef} docked={docked} />
      <main>
        <Opening wordmarkRef={wordmarkRef} docked={docked} />
        <Work />
        <FilmStrip />
        <Currently />
        <Contact />
      </main>
    </>
  );
}
