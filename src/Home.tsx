import { useRef } from "react";
import { useMotionValue } from "motion/react";
import { Header } from "./components/Header";
import { Opening } from "./components/Opening";
import { Work } from "./components/Work";
import { Currently } from "./components/Currently";
import { Contact } from "./components/Contact";

export function Home() {
  const wordmarkRef = useRef<HTMLAnchorElement>(null);
  // 0 until the opening name has docked into the header, then 1.
  const docked = useMotionValue(0);

  return (
    <>
      <a
        href="#work"
        className="label sr-only z-20 bg-ink px-4 py-3 text-bone focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        skip to content
      </a>
      <Header wordmarkRef={wordmarkRef} docked={docked} />
      <main>
        <Opening wordmarkRef={wordmarkRef} docked={docked} />
        <Work />
        <Currently />
        <Contact />
      </main>
    </>
  );
}
