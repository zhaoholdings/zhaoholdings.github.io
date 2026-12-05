import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useMotionValue, useMotionValueEvent, useScroll, type MotionValue } from "motion/react";

// The 3D code (three.js + React Three Fiber) is a separate download, fetched
// only after the page has painted and the browser is idle.
const Scene = lazy(() => import("../three/Scene"));

type Mode = "waiting" | "loading" | "live" | "still";

/** Can this device run the scene well? If not, the still image stays. */
function canRender3D() {
  if (new URLSearchParams(location.search).has("3d")) return true; // QA override
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  try {
    // Refuses software rendering (no real graphics chip), which would be slow.
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * The fixed layer behind the page that holds the 3D scene. It also turns the
 * page's scroll position into the scene's timeline: 0 at the top, 1 when the
 * name has docked, 2 at work, 3 at currently, 4 at the very bottom.
 */
export function Backdrop({ pointer }: { pointer: { x: MotionValue<number>; y: MotionValue<number> } }) {
  const [mode, setMode] = useState<Mode>("waiting");
  const t = useMotionValue(0);
  const { scrollY } = useScroll();
  const marks = useRef([0, 1, 2, 3, 4]);

  const update = (y: number) => {
    const m = marks.current;
    let i = 0;
    while (i < m.length - 2 && y > m[i + 1]) i++;
    t.set(i + Math.min(1, Math.max(0, (y - m[i]) / (m[i + 1] - m[i]))));
  };
  useMotionValueEvent(scrollY, "change", update);

  useLayoutEffect(() => {
    const measure = () => {
      const vh = window.innerHeight;
      const top = (id: string) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      };
      const stage = document.getElementById("top");
      const m = [
        0,
        stage ? top("top") + stage.offsetHeight - vh : vh,
        top("work") + vh * 0.1,
        top("currently") - vh * 0.4,
        document.documentElement.scrollHeight - vh,
      ];
      for (let i = 1; i < m.length; i++) m[i] = Math.max(m[i], m[i - 1] + 1);
      marks.current = m;
      update(window.scrollY);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Decide, then load once the page has finished loading and the browser is idle.
  useEffect(() => {
    if (!canRender3D()) {
      setMode("still");
      return;
    }
    let cancelled = false;
    const start = () => !cancelled && setMode("loading");
    const idle = () =>
      "requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 800);
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => {
      cancelled = true;
    };
  }, []);

  // The page's CSS reads these classes to show or hide the still image.
  useEffect(() => {
    const root = document.documentElement.classList;
    root.toggle("live", mode === "live");
    root.toggle("still", mode === "still");
  }, [mode]);

  const intro = typeof document !== "undefined" && !document.documentElement.classList.contains("seen");

  return (
    <div className="backdrop" aria-hidden>
      {(mode === "loading" || mode === "live") && (
        <Fallback onError={() => setMode("still")}>
          <Suspense fallback={null}>
            <Scene
              t={t}
              pointer={pointer}
              intro={intro}
              onReady={() => setMode("live")}
              onSlow={new URLSearchParams(location.search).has("3d") ? undefined : () => setMode("still")}
            />
          </Suspense>
        </Fallback>
      )}
    </div>
  );
}

/** If the 3D code fails to load or crashes, quietly keep the still image. */
class Fallback extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
