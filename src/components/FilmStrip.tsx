import { useLayoutEffect, useRef, useState } from "react";
import * as m from "motion/react-m";
import { useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { photos } from "../content";
import { MaskHeading } from "./MaskHeading";

/**
 * A strip of photographs that travels sideways as you scroll down. The track is
 * pinned while it crosses the screen; scrolling itself stays native. Hidden
 * until photos are added in content.ts. With reduced motion it becomes a plain
 * row you can swipe.
 */
export function FilmStrip() {
  if (photos.items.length === 0) return null;
  return <Strip />;
}

function Strip() {
  const track = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const travel = useMotionValue(0);
  const [height, setHeight] = useState<number | null>(null);

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const x = useTransform(() => -scrollYProgress.get() * travel.get());

  useLayoutEffect(() => {
    const el = row.current;
    if (!el || reduce) return;
    const measure = () => {
      const distance = Math.max(0, el.scrollWidth - window.innerWidth);
      travel.set(distance);
      setHeight(window.innerHeight + distance);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduce, travel]);

  return (
    <section id="photographs" aria-labelledby="photographs-h" className="pt-[var(--section-gap)]">
      <div className="wrap">
        <MaskHeading id="photographs-h">{photos.title}</MaskHeading>
      </div>
      <div ref={track} className="film-track" style={height && !reduce ? { height } : undefined}>
        <div className="film-frame">
          <m.div ref={row} className="film-row wrap" style={reduce ? undefined : { x }}>
            {photos.items.map((p) => (
              <figure key={p.src} className="film-item">
                <picture>
                  <source srcSet={p.src.replace(/\.webp$/, ".avif")} type="image/avif" />
                  <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" />
                </picture>
                {p.caption && <figcaption className="label mt-3">{p.caption}</figcaption>}
              </figure>
            ))}
          </m.div>
        </div>
      </div>
    </section>
  );
}
