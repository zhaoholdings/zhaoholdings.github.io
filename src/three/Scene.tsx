import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import {
  Euler,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  PointLight,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Bricks, HEIGHT, PITCH, SLICE_D, SLICE_H, SLICE_W, SLICES } from "./bricks";
import { buildEnvironment } from "./environment";
import { isNarrow, sample, type Key } from "./timeline";

// The physics engine is a separate download, fetched once the scene is running.
const PhysicsWorld = lazy(() => import("./Physics"));
const now = () => performance.now() / 1000;

/** A number that changes over time and can be read without re-rendering (a Motion value). */
type Live = { get(): number; on(event: "change", cb: () => void): () => void };

export type SceneProps = {
  /** Timeline position, 0–4, driven by scroll. */
  t: Live;
  /** Cursor position, −1 to 1 on each axis. Stays 0 on touch devices. */
  pointer: { x: Live; y: Live };
  /** Play the one-time entrance (first visit only). */
  intro: boolean;
  /** Render one fixed frame, centred: used to make the fallback image. */
  still?: boolean;
  onReady?: () => void;
  /** Called if the device can't keep a smooth frame rate. */
  onSlow?: () => void;
};

const FOV = 30;

/** Same "random" numbers every visit, so the break-apart is always the same shape. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export default function Scene(props: SceneProps) {
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const maxDpr = props.still ? 2 : touch ? 1.5 : 1.75;

  return (
    <Canvas
      dpr={[1, maxDpr]}
      frameloop="demand"
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !props.still }}
      camera={{ fov: FOV, near: 0.1, far: 100, position: [0, 0, 12] }}
      style={{ position: "absolute", inset: 0 }}
    >
      <World {...props} />
    </Canvas>
  );
}

function World({ t, pointer, intro, still, onReady, onSlow }: SceneProps) {
  const { gl, scene, invalidate, get } = useThree();
  const mesh = useRef<InstancedMesh>(null);
  const light = useRef<PointLight>(null);

  const geometry = useMemo(() => new RoundedBoxGeometry(SLICE_W, SLICE_H, SLICE_D, 3, 0.014), []);
  // Fully metallic and nearly mirror-smooth: what you see is reflected light.
  const material = useMemo(() => new MeshStandardMaterial({ color: "#e2e1dd", metalness: 1, roughness: 0.12 }), []);

  // Each slice's direction and tumble when the monolith breaks apart.
  const scatter = useMemo(() => {
    const r = seeded(11);
    return Array.from({ length: SLICES }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      return {
        dir: new Vector3(side * (0.6 + r()), (r() - 0.5) * 0.8, (r() - 0.5) * 1.6),
        rot: new Vector3((r() - 0.5) * 2.2, (r() - 0.5) * 2.8, (r() - 0.5) * 1.6),
      };
    });
  }, []);

  // The studio lighting the chrome reflects, generated on the device.
  useEffect(() => {
    const env = buildEnvironment(gl);
    scene.environment = env;
    invalidate();
    return () => env.dispose();
  }, [gl, scene, invalidate]);

  // Redraw only when something changes: scroll, the cursor, or an animation in progress.
  useEffect(() => {
    const offs = [t.on("change", invalidate), pointer.x.on("change", invalidate), pointer.y.on("change", invalidate)];
    return () => offs.forEach((off) => off());
  }, [t, pointer, invalidate]);

  const live = useRef({
    cur: null as Key | null,
    target: { ...sample(0, false) },
    px: 0,
    py: 0,
    entrance: intro && !still ? 0 : 1,
    frames: [] as number[],
    readyIn: 2,
  });
  const dummy = useMemo(() => new Object3D(), []);
  const tilt = useMemo(() => ({ e: new Euler(), q: new Quaternion() }), []);
  const bricks = useMemo(() => new Bricks(window.matchMedia("(pointer: coarse)").matches ? 6 : 10), []);
  const interactive = useRef(false);
  const homeTimer = useRef({ id: 0, at: 0 });

  // Load the physics engine once the scene is up and the page is idle.
  const [physicsOn, setPhysicsOn] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (still || !ready) return;
    const id = "requestIdleCallback" in window ? requestIdleCallback(() => setPhysicsOn(true), { timeout: 3000 }) : 0;
    const fallback = id ? 0 : window.setTimeout(() => setPhysicsOn(true), 1500);
    return () => {
      if (id) cancelIdleCallback(id);
      clearTimeout(fallback);
    };
  }, [still, ready]);

  useBrickHands({ bricks, mesh, interactive, invalidate, get, enabled: !still });

  useFrame((state, delta) => {
    const s = live.current;
    const dt = Math.min(delta, 0.1);
    const { width, height } = state.size;
    const narrow = isNarrow(width, height);

    // 1. Where should everything be? Read scroll, look up the choreography.
    const target = sample(still ? 0 : t.get(), still ? false : narrow, s.target);
    if (still) {
      target.x = 0;
      target.y = 0;
    }

    // 2. Ease toward it. Gives the motion weight without lagging behind your finger.
    if (!s.cur) s.cur = { ...target };
    const c = s.cur;
    const k = still ? 1 : 1 - Math.exp(-5 * dt);
    let moving = false;
    for (const key in target) {
      const p = key as keyof Key;
      const d = target[p] - c[p];
      if (Math.abs(d) > 1e-4) moving = true;
      c[p] += d * k;
    }
    const kp = 1 - Math.exp(-3 * dt);
    const dx = (still ? 0 : pointer.x.get()) - s.px;
    const dy = (still ? 0 : pointer.y.get()) - s.py;
    s.px += dx * kp;
    s.py += dy * kp;
    if (Math.abs(dx) + Math.abs(dy) > 1e-4) moving = true;

    // 3. First visit: the object turns in from edge-on as the light comes up.
    if (s.entrance < 1) {
      s.entrance = Math.min(1, s.entrance + dt / 2.6);
      moving = true;
    }
    const e = 1 - Math.pow(1 - s.entrance, 3);

    // A slow breath in the light while the opening is on screen.
    const breathing = !still && c.dim > 0.9 && t.get() < 1.2;
    const breath = breathing ? Math.sin(state.clock.elapsedTime * 0.4) * 0.14 : 0;

    // 4. Lay out the slices: stacked, twisted, spread, or flung apart. Then turn
    //    the whole object (its spin, plus a lean toward the cursor).
    tilt.q.setFromEuler(tilt.e.set(0.06 - s.py * 0.1, c.spin - (1 - e) * 1.9 + s.px * 0.22, 0));
    for (let i = 0; i < SLICES; i++) {
      const u = i / (SLICES - 1) - 0.5;
      const { dir, rot } = scatter[i];
      dummy.position.set(0, u * (SLICES - 1) * PITCH * (1 + c.spread), 0).addScaledVector(dir, c.scatter * 1.8);
      dummy.rotation.set(rot.x * c.scatter, c.twist * u + rot.y * c.scatter, rot.z * c.scatter);
      const b = bricks.list[i];
      b.hp.copy(dummy.position).applyQuaternion(tilt.q);
      b.hq.setFromEuler(dummy.rotation).premultiply(tilt.q);
    }
    // Bricks can be knocked about only where the object is bright and in front.
    interactive.current = !still && s.entrance >= 1 && c.dim > 0.6;
    const m = mesh.current;
    const physics = m ? bricks.update(dt, now(), m, interactive.current) : false;
    if (physics) moving = true;
    else if (bricks.loose) {
      // Everything has settled: stop drawing, and wake up when it's time to go home.
      const h = homeTimer.current;
      if (h.at !== bricks.homeAt) {
        clearTimeout(h.id);
        h.at = bricks.homeAt;
        h.id = window.setTimeout(invalidate, Math.max(0, (h.at - now()) * 1000) + 30);
      }
    }

    // 5. The camera orbits the object. Its distance sets the object's size on screen;
    //    shifting its frame (not the object) places it left, right, up or down.
    const cam = state.camera as PerspectiveCamera;
    const dist = HEIGHT / (2 * c.f * Math.tan((FOV * Math.PI) / 360));
    const lift = 0.1 + s.py * 0.05;
    cam.position.set(
      dist * Math.sin(c.orbit) * Math.cos(lift),
      dist * Math.sin(lift),
      dist * Math.cos(c.orbit) * Math.cos(lift),
    );
    cam.lookAt(0, 0, 0);
    cam.setViewOffset(width, height, (-c.x * width) / 2, (c.y * height) / 2, width, height);
    cam.updateProjectionMatrix();

    // 6. The light: turn the reflected studio and move the one key light with it.
    const turn = c.light + s.px * 0.5 + breath;
    state.scene.environmentRotation.set(0, turn, 0);
    state.scene.environmentIntensity = c.dim * (0.15 + 0.85 * e);
    if (light.current) {
      const a = turn * 0.8 + 0.7;
      light.current.position.set(Math.cos(a) * 4, 2.2, Math.sin(a) * 4 + 1.5);
      light.current.intensity = 40 * c.dim * e;
    }

    // 7. Tell the page when the first frames are on screen, and watch the frame rate.
    if (s.readyIn > 0 && --s.readyIn === 0) {
      onReady?.();
      setReady(true);
    }
    if (!still && onSlow && s.frames.length < 90 && delta < 0.5) {
      s.frames.push(delta);
      if (s.frames.length === 90) {
        const sorted = [...s.frames].sort((a, b) => a - b);
        if (sorted[45] > 1 / 24) onSlow(); // median slower than 24fps
      }
    }

    if (moving || breathing || s.readyIn > 0 || s.frames.length < 90) invalidate();
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, SLICES]} frustumCulled={false} />
      <pointLight ref={light} color="#fff4ea" distance={12} decay={2} />
      {physicsOn && (
        <Quiet>
          <Suspense fallback={null}>
            <PhysicsWorld bricks={bricks} clock={now} />
          </Suspense>
        </Quiet>
      )}
    </>
  );
}

/** If the physics engine can't load, the sculpture simply stays untouchable. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Hands = {
  bricks: Bricks;
  mesh: React.RefObject<InstancedMesh | null>;
  interactive: React.RefObject<boolean>;
  invalidate: () => void;
  get: () => RootState;
  enabled: boolean;
};

/** Things on the page that keep their own clicks. */
const own = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("a, button, input, textarea, select, label, summary, dialog, figure");

/**
 * The scene sits behind the page, so clicks land on the page. We listen on the
 * window, cast a ray from the camera through the pointer, and see if it hits a
 * brick. Mouse: press and drag to carry a brick, let go to throw it, click to
 * knock it. Touch: a quick tap knocks it; a swipe is left to scroll the page.
 */
function useBrickHands({ bricks, mesh, interactive, invalidate, get, enabled }: Hands) {
  useEffect(() => {
    if (!enabled) return;
    const ray = new Raycaster();
    const ndc = new Vector2();
    const plane = new Plane();
    const point = new Vector3();
    const root = document.documentElement;

    const pick = (x: number, y: number) => {
      const m = mesh.current;
      if (!m || !bricks.ready || !interactive.current) return null;
      const rect = get().gl.domElement.getBoundingClientRect();
      ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, get().camera);
      m.boundingSphere = null; // bricks move; let three re-measure
      const hit = ray.intersectObject(m, false)[0];
      return hit && hit.instanceId != null ? { i: hit.instanceId, point: hit.point.clone() } : null;
    };

    // Push away from where it was hit, across the screen, a little into it and up.
    const push = (i: number, at: Vector3) => {
      const b = bricks.list[i];
      const centre = b.mode === "home" ? b.hp : b.p;
      const view = ray.ray.direction;
      const dir = centre.clone().sub(at);
      dir.addScaledVector(view, -dir.dot(view));
      if (dir.length() < 0.12) dir.crossVectors(view, new Vector3(0, 1, 0)).multiplyScalar(Math.random() < 0.5 ? -1 : 1);
      // Mostly sideways: lifting it would wedge it against the brick above.
      return dir.normalize().addScaledVector(view, 0.3).add(new Vector3(0, 0.08, 0)).normalize();
    };

    let drag: { i: number; x: number; y: number; at: number; point: Vector3 } | null = null;
    let tap: { id: number; x: number; y: number; at: number; hit: ReturnType<typeof pick> } | null = null;

    const down = (e: PointerEvent) => {
      if (own(e.target)) return;
      if (e.pointerType !== "mouse") {
        tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, hit: pick(e.clientX, e.clientY) };
        return;
      }
      if (e.button !== 0) return;
      const hit = pick(e.clientX, e.clientY);
      if (!hit || !bricks.grab(hit.i, hit.point, now())) return;
      e.preventDefault(); // no text selection while carrying a brick
      plane.setFromNormalAndCoplanarPoint(get().camera.getWorldDirection(new Vector3()), hit.point);
      drag = { i: hit.i, x: e.clientX, y: e.clientY, at: e.timeStamp, point: hit.point };
      root.style.cursor = "grabbing";
      invalidate();
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (drag && bricks.held) {
        pick(e.clientX, e.clientY) ?? ray.setFromCamera(ndc, get().camera);
        if (ray.ray.intersectPlane(plane, point)) bricks.held.target.copy(point);
        invalidate();
        return;
      }
      if (e.buttons) return;
      root.style.cursor = !own(e.target) && pick(e.clientX, e.clientY) ? "grab" : "";
    };

    const up = (e: PointerEvent) => {
      if (drag && e.pointerType === "mouse") {
        const quick = e.timeStamp - drag.at < 250 && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6;
        const { i, point: at } = drag;
        drag = null;
        bricks.drop(now());
        if (quick) bricks.knock(i, at, push(i, at), now());
        root.style.cursor = "grab";
        invalidate();
        return;
      }
      if (tap && e.pointerId === tap.id) {
        const quick = e.timeStamp - tap.at < 300 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10;
        const hit = tap.hit;
        tap = null;
        if (quick && hit && interactive.current) {
          pick(e.clientX, e.clientY); // aim the push along the current view
          bricks.knock(hit.i, hit.point, push(hit.i, hit.point), now());
          invalidate();
        }
      }
    };
    const cancel = () => {
      tap = null;
    };

    // ── the hidden one ──
    let typed = "";
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-6);
      if (typed === "argent") rain();
    };
    let taps = 0;
    let last = 0;
    const click = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(".wordmark, h1")) return;
      taps = e.timeStamp - last < 700 ? taps + 1 : 1;
      last = e.timeStamp;
      if (taps >= 5) {
        taps = 0;
        rain();
      }
    };
    const rain = () => {
      if (!bricks.ready) return;
      bricks.rain(now());
      invalidate();
    };

    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    window.addEventListener("click", click);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("click", click);
      root.style.cursor = "";
    };
  }, [bricks, mesh, interactive, invalidate, get, enabled]);
}
