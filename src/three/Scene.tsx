import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Group, InstancedMesh, MeshStandardMaterial, Object3D, PerspectiveCamera, PointLight, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildEnvironment } from "./environment";
import { isNarrow, sample, type Key } from "./timeline";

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

// ── the object ────────────────────────────────────────────────────────────
const SLICES = 18;
const SLICE_H = 0.155;
const PITCH = SLICE_H + 0.0035; // slice plus a hairline seam
const HEIGHT = SLICES * PITCH;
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
  const { gl, scene, invalidate } = useThree();
  const group = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const light = useRef<PointLight>(null);

  const geometry = useMemo(() => new RoundedBoxGeometry(0.95, SLICE_H, 0.36, 3, 0.014), []);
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

    // 4. Lay out the slices: stacked, twisted, spread, or flung apart.
    const m = mesh.current;
    if (m) {
      for (let i = 0; i < SLICES; i++) {
        const u = i / (SLICES - 1) - 0.5;
        const { dir, rot } = scatter[i];
        dummy.position.set(0, u * (SLICES - 1) * PITCH * (1 + c.spread), 0).addScaledVector(dir, c.scatter * 1.8);
        dummy.rotation.set(rot.x * c.scatter, c.twist * u + rot.y * c.scatter, rot.z * c.scatter);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    if (group.current) {
      group.current.rotation.set(0.06 - s.py * 0.1, c.spin - (1 - e) * 1.9 + s.px * 0.22, 0);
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
    if (s.readyIn > 0 && --s.readyIn === 0) onReady?.();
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
      <group ref={group}>
        <instancedMesh ref={mesh} args={[geometry, material, SLICES]} />
      </group>
      <pointLight ref={light} color="#fff4ea" distance={12} decay={2} />
    </>
  );
}
