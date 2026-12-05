import type { Ref } from "react";
import * as m from "motion/react-m";
import type { MotionValue } from "motion/react";
import { nav, site } from "../content";

type Props = {
  /** Where the opening name docks. Measured by Opening. */
  wordmarkRef?: Ref<HTMLAnchorElement>;
  /** 0 → 1 as the name docks. Omit to show the wordmark from the start. */
  docked?: MotionValue<number>;
  /** Prefix for nav links, so they work from the 404 page too. */
  base?: string;
};

export function Header({ wordmarkRef, docked, base = "" }: Props) {
  return (
    <header className="wrap fixed inset-x-0 top-0 z-10 pt-[env(safe-area-inset-top)]">
      {/* The header's ground is transparent while the opening name travels into it,
          and turns solid at the handoff, when content starts passing beneath. */}
      <m.div aria-hidden className="header-ground absolute inset-0 -z-10 bg-ink" style={docked ? { opacity: docked } : undefined} />
      <div className="flex h-[calc(var(--header-h)-env(safe-area-inset-top))] items-center justify-between gap-6">
        <m.a
          ref={wordmarkRef}
          href={base ? "/" : "#top"}
          className="wordmark -my-3 block py-3"
          style={docked ? { opacity: docked } : undefined}
        >
          {site.name}
        </m.a>
        <nav aria-label="Sections" className="load-nav">
          <ul className="flex gap-5 text-small md:gap-8">
            {nav.map((item) => (
              <li key={item.href}>
                <a href={base + item.href} className="link py-3">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {/* Hairline appears only once the page has content scrolling beneath it. */}
      <m.div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-px bg-graphite"
        style={docked ? { opacity: docked } : undefined}
      />
    </header>
  );
}
