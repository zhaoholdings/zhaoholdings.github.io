import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import * as m from "motion/react-m";
import { cubicBezier, useMotionValue, useMotionValueEvent, useScroll, type MotionValue } from "motion/react";
import { intro, opening, site } from "../content";
import { move, rise, settle } from "../motion";
import { featuresLoaded } from "../lazy";

type Props = {
  wordmarkRef: RefObject<HTMLAnchorElement | null>;
  docked: MotionValue<number>;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Where v sits between a and b, as 0–1. */
const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
const easeMove = cubicBezier(...move);
const easeSettle = cubicBezier(...settle);

/**
 * The opening. The name fills the screen; scrolling carries it into the header,
 * where it stays as the wordmark, and the intro develops in the space it leaves.
 *
 * The stage is taller than the screen and its frame is sticky, so scrolling stays
 * native: nothing is intercepted or smoothed. Only transform and opacity change.
 * With reduced motion the CSS drops the pin and nothing moves (see styles.css).
 */
export function Opening({ wordmarkRef, docked }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);

  // Geometry, measured from layout (never from transformed boxes).
  const geo = useRef({ pin: 0, dx: 0, dy: 0, s: 1, dockAt: 0 });

  const { scrollY } = useScroll();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const nameOpacity = useMotionValue(1);
  const lineOpacity = useMotionValue(1);
  const cueOpacity = useMotionValue(1);
  const introOpacity = useMotionValue(0);
  const introY = useMotionValue(rise);
  // Each intro word brightens on its own. Written straight to the DOM: one
  // opacity per word, every scroll frame, without re-rendering React.
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const setWords = useCallback((fn: (i: number, n: number) => number) => {
    const list = words.current;
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el) el.style.opacity = String(fn(i, list.length));
    }
  }, []);

  const update = useCallback(
    (sy: number) => {
      const g = geo.current;

      if (g.pin <= 0) {
        // Still mode: the name stays put; the wordmark fades in as it passes under the header.
        docked.set(range(sy, g.dockAt, g.dockAt + 48));
        setWords(() => 1);
        return;
      }

      // p: 0 at the top of the page, 1 when the frame unpins.
      const p = clamp01(sy / g.pin);

      // 0 – 0.50  the name travels to the wordmark's exact position and size
      const d = easeMove(range(p, 0, 0.5));
      x.set(g.dx * d);
      y.set(g.dy * d);
      scale.set(1 + (g.s - 1) * d);

      // 0.49 – 0.535  handoff: the scaled name gives way to the crisp header wordmark.
      // Sequential, not a crossfade, so the two cuts never show as a double image.
      nameOpacity.set(1 - range(p, 0.49, 0.515));
      docked.set(range(p, 0.51, 0.535));

      // 0 – 0.25  the opening line and the cue step back
      lineOpacity.set(1 - range(p, 0, 0.25));
      cueOpacity.set(1 - range(p, 0, 0.1));

      // 0.28 – 0.48  the intro rises in, muted
      const i = easeSettle(range(p, 0.28, 0.48));
      introOpacity.set(i);
      introY.set(rise * (1 - i));

      // 0.45 – 0.97  then each word brightens to bone, in reading order
      setWords((w, n) => {
        const start = 0.45 + (w / n) * 0.44;
        return 0.3 + 0.7 * range(p, start, start + 0.08);
      });
    },
    [docked, x, y, scale, nameOpacity, lineOpacity, cueOpacity, introOpacity, introY, setWords],
  );

  useMotionValueEvent(scrollY, "change", update);

  // Re-measure once Motion's features have loaded (see lazy.ts).
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    featuresLoaded.then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const frame = frameRef.current;
    const name = nameRef.current;
    const wm = wordmarkRef.current;
    if (!stage || !frame || !name || !wm) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const measure = () => {
      // Name position inside the frame. While pinned, the frame sits at the top
      // of the viewport, so this is also its position on screen.
      let left = 0;
      let top = 0;
      for (let el: HTMLElement | null = name; el && el !== frame; el = el.offsetParent as HTMLElement | null) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }

      const wmStyle = getComputedStyle(wm);
      const wmRect = wm.getBoundingClientRect();
      const wmLeft = wmRect.left + parseFloat(wmStyle.paddingLeft);
      const wmTop = wmRect.top + parseFloat(wmStyle.paddingTop);
      // Match widths, not font sizes: the optical-size axis makes the small
      // wordmark a touch wider than the display name scaled down.
      const wmWidth = wm.offsetWidth - parseFloat(wmStyle.paddingLeft) - parseFloat(wmStyle.paddingRight);

      const pin = reduce.matches ? 0 : stage.offsetHeight - frame.offsetHeight;
      const stageTop = stage.getBoundingClientRect().top + window.scrollY;

      geo.current = {
        pin,
        dx: wmLeft - left,
        dy: wmTop - top,
        s: wmWidth / name.offsetWidth,
        dockAt: stageTop + top - wmTop,
      };

      if (pin <= 0) {
        x.set(0);
        y.set(0);
        scale.set(1);
        nameOpacity.set(1);
        lineOpacity.set(1);
        cueOpacity.set(1);
        introOpacity.set(1);
        introY.set(0);
      }
      update(window.scrollY);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(name);
    window.addEventListener("resize", measure);
    reduce.addEventListener("change", measure);
    document.fonts?.ready.then(measure);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      reduce.removeEventListener("change", measure);
    };
  }, [ready, wordmarkRef, update, x, y, scale, nameOpacity, lineOpacity, cueOpacity, introOpacity, introY]);

  const introWords = intro.join(" ").split(" ");

  return (
    <div ref={stageRef} id="top" className="stage">
      <div ref={frameRef} className="stage-frame">
        {/* The 3D object's still image: shown before the scene loads on repeat
            visits, and instead of it with reduced motion or without WebGL. */}
        <div className="object-anchor" aria-hidden>
          <picture>
            <source srcSet="/poster.avif" type="image/avif" />
            <img src="/poster.webp" alt="" width={1200} height={1200} decoding="async" />
          </picture>
        </div>

        <div className="hero wrap">
          <div className="load-line">
            <m.p className="serif mb-[clamp(1.5rem,4svh,3rem)] max-w-[24ch] text-lead" style={{ opacity: lineOpacity }}>
              {opening.line}
            </m.p>
          </div>
          <m.h1
            ref={nameRef}
            className="display name-mask w-fit origin-top-left"
            style={{ x, y, scale, opacity: nameOpacity }}
          >
            <span className="sr-only">{site.name}</span>
            <span aria-hidden>
              {[...site.name].map((ch, i) => (
                <span key={i} className="letter" style={{ "--i": i } as React.CSSProperties}>
                  {ch === " " ? "\u00a0" : ch}
                </span>
              ))}
            </span>
          </m.h1>
        </div>

        <div className="intro wrap">
          <div className="cols">
            <m.p
              data-reveal
              className="serif col-span-4 text-lead md:col-span-7 md:col-start-3 xl:col-span-6 xl:col-start-3"
              style={{ opacity: introOpacity, y: introY }}
            >
              {introWords.map((w, i) => (
                <span key={i}>
                  <span
                    ref={(el) => {
                      words.current[i] = el;
                    }}
                    className="intro-word"
                  >
                    {w}
                  </span>
                  {i < introWords.length - 1 ? " " : null}
                </span>
              ))}
            </m.p>
          </div>
        </div>

        <m.p aria-hidden className="cue label load-cue" style={{ opacity: cueOpacity }}>
          scroll
        </m.p>
      </div>
    </div>
  );
}
