import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as m from "motion/react-m";
import { useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { photos, type Photo } from "../content";
import { MaskHeading } from "./MaskHeading";

/**
 * A strip of photographs that travels sideways as you scroll down. The track is
 * pinned while it crosses the screen; scrolling itself stays native. Hidden
 * until photos are added in content.ts. With reduced motion it becomes a plain
 * row you can swipe.
 *
 * Each photo arrives as a dim negative and develops into the real image the
 * first time it slides into view, like a print in the developer tray. Once
 * developed, tapping it shows it larger.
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
  const [open, setOpen] = useState<Photo | null>(null);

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
              <Print key={p.src} photo={p} onOpen={() => setOpen(p)} />
            ))}
          </m.div>
        </div>
      </div>
      <Lightbox photo={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function Picture({ photo, lazy = true }: { photo: Photo; lazy?: boolean }) {
  return (
    <picture>
      <source srcSet={photo.src.replace(/\.webp$/, ".avif")} type="image/avif" />
      <img
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={lazy ? "lazy" : undefined}
        decoding="async"
      />
    </picture>
  );
}

/** One photo: a negative until it's mostly on screen, then it develops (CSS does the fade). */
function Print({ photo, onOpen }: { photo: Photo; onOpen: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [developed, setDeveloped] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || developed) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        // Mostly on screen, or (for a photo wider than a phone) filling half of it.
        const wide = entry.intersectionRect.width >= window.innerWidth * 0.5;
        if (entry.isIntersecting && (entry.intersectionRatio >= 0.6 || wide)) {
          setDeveloped(true);
          io.disconnect();
        }
      },
      { threshold: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [developed]);

  return (
    <figure ref={ref} className={developed ? "film-item film-print developed" : "film-item film-print"}>
      <button
        type="button"
        className="block"
        aria-label={`View larger: ${photo.alt}`}
        onClick={() => developed && onOpen()}
      >
        <Picture photo={photo} />
      </button>
      {photo.caption && <figcaption className="label mt-3">{photo.caption}</figcaption>}
    </figure>
  );
}

/** The photo, large, on near-black. Tap, swipe, or Esc to close. */
function Lightbox({ photo, onClose }: { photo: Photo | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (photo && !d.open) d.showModal();
    if (!photo && d.open) d.close();
  }, [photo]);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={photo?.alt}
      onClose={onClose}
      onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 10) onClose(); // a tap
      }}
      onPointerCancel={() => (start.current = null)}
      onTouchEnd={(e) => {
        // A swipe in any direction closes it too.
        const s = start.current;
        const t = e.changedTouches[0];
        if (s && t && Math.hypot(t.clientX - s.x, t.clientY - s.y) > 60) onClose();
      }}
    >
      {photo && (
        <figure>
          <Picture photo={photo} lazy={false} />
          {photo.caption && <figcaption className="label mt-4">{photo.caption}</figcaption>}
        </figure>
      )}
    </dialog>
  );
}
