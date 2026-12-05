import { Matrix4, Quaternion, Vector3, type InstancedMesh } from "three";
import type { RapierRigidBody } from "@react-three/rapier";

// ── the object's measurements, shared by the scene and the physics ─────────
export const SLICES = 18;
export const SLICE_H = 0.155;
export const SLICE_W = 0.95;
export const SLICE_D = 0.36;
export const PITCH = SLICE_H + 0.0035; // slice plus a hairline seam
export const HEIGHT = SLICES * PITCH;
/** The invisible floor knocked bricks land on, a little below the sculpture. */
export const FLOOR_Y = -HEIGHT / 2 - 0.5;
export const GRAVITY = 14;
/** Steel-like density; the physics module gives each brick this weight. */
export const DENSITY = 7.8;
const MASS = DENSITY * SLICE_W * SLICE_H * SLICE_D;

/** Seconds without a touch before loose bricks go home. */
const REST = 4;
/** How long the glide home takes, and the gap between one brick and the next. */
const RETURN = 1.3;
const STAGGER = 0.07;

/** What the physics module hands over once it has loaded. */
export type PhysicsApi = {
  bodies: (RapierRigidBody | null)[];
  step: (dt: number) => void;
  dynamic: number;
  kinematic: number;
};

type Mode = "home" | "held" | "free" | "return";
type Brick = {
  mode: Mode;
  /** Home: where the choreography wants it this frame. */
  hp: Vector3;
  hq: Quaternion;
  /** Where it actually is when loose. */
  p: Vector3;
  q: Quaternion;
  /** Gliding home: where it started, how far along, when it starts. */
  fp: Vector3;
  fq: Quaternion;
  t: number;
  delay: number;
  since: number;
  /** A push waiting for the body to become loose (takes effect after one step). */
  kick: { lin: Vector3; ang: Vector3 } | null;
};

const v = new Vector3();
const w = new Vector3();
const m4 = new Matrix4();
const ONE = new Vector3(1, 1, 1);
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * Every brick is either home (placed by the scroll choreography), loose (moved
 * by physics), held (following the cursor) or gliding home. The physics bodies
 * of home bricks are pushed along with the choreography, so loose bricks hit
 * them where you see them.
 */
export class Bricks {
  list: Brick[] = Array.from({ length: SLICES }, () => ({
    mode: "home" as Mode,
    hp: new Vector3(),
    hq: new Quaternion(),
    p: new Vector3(),
    q: new Quaternion(),
    fp: new Vector3(),
    fq: new Quaternion(),
    t: 0,
    delay: 0,
    since: 0,
    kick: null,
  }));
  physics: PhysicsApi | null = null;
  /** Seconds (scene clock) of the last knock, throw or rain. */
  touched = -Infinity;
  held: { i: number; local: Vector3; target: Vector3 } | null = null;
  raining = false;
  private stepping = false;

  constructor(private cap: number) {}

  get ready() {
    return !!this.physics;
  }
  get loose() {
    return this.list.some((b) => b.mode !== "home");
  }

  /** Home bricks' physics bodies jump straight to where they're drawn. */
  private snapHome() {
    const ph = this.physics!;
    this.list.forEach((b, i) => {
      const body = ph.bodies[i];
      if (!body || b.mode !== "home") return;
      body.setTranslation(b.hp, false);
      body.setRotation(b.hq, false);
    });
  }

  private free(i: number, now: number) {
    const ph = this.physics!;
    const b = this.list[i];
    const body = ph.bodies[i];
    if (!body) return null;
    if (!this.stepping) this.snapHome();
    if (b.mode === "home" || b.mode === "return") {
      // Too many loose? The one that's been loose longest goes home first.
      const out = this.list.filter((x) => x.mode === "free" || x.mode === "held");
      if (!this.raining && out.length >= this.cap) {
        const oldest = out.filter((x) => x.mode === "free").sort((a, c) => a.since - c.since)[0];
        if (!oldest) return null;
        this.goHome(this.list.indexOf(oldest), 0);
      }
      const from = b.mode === "home" ? b.hp : b.p;
      const fromQ = b.mode === "home" ? b.hq : b.q;
      body.setBodyType(ph.dynamic, true);
      body.setTranslation(from, true);
      body.setRotation(fromQ, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      b.p.copy(from);
      b.q.copy(fromQ);
      b.since = now;
    }
    b.mode = "free";
    this.touched = now;
    return body;
  }

  /** A click or tap: push the brick away from where it was hit. */
  knock(i: number, point: Vector3, push: Vector3, now: number) {
    const body = this.free(i, now);
    if (!body) return;
    // Set its speed and spin directly, after the next physics step: a body
    // that was just held in place only becomes free to move at that step.
    const b = this.list[i];
    const speed = 4.6;
    // Hit off-centre and it spins: spin axis = lever arm × push direction.
    const ang = point.clone().sub(b.p).cross(push).multiplyScalar(speed * 5);
    b.kick = { lin: push.clone().multiplyScalar(speed), ang };
  }

  /** Desktop: pick a brick up at a point on its surface. */
  grab(i: number, point: Vector3, now: number) {
    const body = this.free(i, now);
    if (!body) return false;
    const b = this.list[i];
    b.mode = "held";
    body.setAngularDamping(2.5);
    // Remember where on the brick it was grabbed, in the brick's own terms.
    const local = point.clone().sub(b.p).applyQuaternion(b.q.clone().invert());
    this.held = { i, local, target: point.clone() };
    return true;
  }

  drop(now: number) {
    const h = this.held;
    if (!h) return;
    const body = this.physics?.bodies[h.i];
    this.list[h.i].mode = "free";
    this.held = null;
    this.touched = now;
    if (!body) return;
    body.setAngularDamping(0.35);
    const lv = body.linvel();
    const speed = Math.hypot(lv.x, lv.y, lv.z);
    if (speed > 16) body.setLinvel({ x: (lv.x / speed) * 16, y: (lv.y / speed) * 16, z: (lv.z / speed) * 16 }, true);
  }

  /** A loose brick hit a home brick hard enough to knock it out too. */
  bump(i: number, other: RapierRigidBody | undefined, now: number) {
    if (!this.physics || this.list[i].mode !== "home" || !other || other.isKinematic() || other.isFixed()) return;
    const lv = other.linvel();
    const speed = Math.hypot(lv.x, lv.y, lv.z);
    if (speed < 3.5) return;
    const body = this.free(i, now);
    body?.setLinvel({ x: lv.x * 0.35, y: lv.y * 0.35, z: lv.z * 0.35 }, true);
  }

  /** The easter egg: every brick falls from above, piles up, then rebuilds. */
  rain(now: number) {
    const ph = this.physics;
    if (!ph) return;
    if (!this.stepping) this.snapHome();
    this.held = null;
    this.raining = true;
    const order = this.list.map((_, i) => i).sort(() => Math.random() - 0.5);
    order.forEach((i, n) => {
      const b = this.list[i];
      const body = ph.bodies[i];
      if (!body) return;
      body.setBodyType(ph.dynamic, true);
      body.setAngularDamping(0.35);
      b.p.set((Math.random() - 0.5) * 1.6, HEIGHT * 0.95 + n * 0.42, (Math.random() - 0.5) * 0.9);
      b.q.setFromAxisAngle(v.set(Math.random(), Math.random(), Math.random()).normalize(), Math.random() * Math.PI);
      body.setTranslation(b.p, true);
      body.setRotation(b.q, true);
      body.setLinvel({ x: 0, y: -3, z: 0 }, true);
      body.setAngvel({ x: (Math.random() - 0.5) * 4, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 4 }, true);
      b.mode = "free";
      b.since = now;
    });
    this.touched = now + 1.6; // let the pile sit a moment before rebuilding
  }

  private goHome(i: number, delay: number) {
    const ph = this.physics!;
    const b = this.list[i];
    const body = ph.bodies[i];
    if (body) {
      body.setBodyType(ph.kinematic, true);
      body.setAngularDamping(0.35);
    }
    b.fp.copy(b.p);
    b.fq.copy(b.q);
    b.t = 0;
    b.delay = delay;
    b.mode = "return";
  }

  /** Everything loose glides home, lowest first, one after another. */
  homeAll() {
    if (!this.physics) return;
    this.held = null;
    this.raining = false;
    const loose = this.list
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => b.mode === "free" || b.mode === "held")
      .sort((a, c) => a.b.p.y - c.b.p.y);
    loose.forEach(({ i }, n) => this.goHome(i, n * STAGGER));
  }

  /**
   * Run one frame: move physics on, glide bricks home, write every brick into
   * the mesh. Returns true while anything is still moving.
   */
  update(dt: number, now: number, mesh: InstancedMesh, interactive: boolean) {
    const ph = this.physics;
    if (!ph || !this.loose) {
      this.stepping = false;
      this.list.forEach((b, i) => mesh.setMatrixAt(i, m4.compose(b.hp, b.hq, ONE)));
      mesh.instanceMatrix.needsUpdate = true;
      return false;
    }

    const restless = this.list.some((b) => b.mode === "free" || b.mode === "held");
    if (restless && !this.held && (now - this.touched > REST || (!interactive && !this.raining))) this.homeAll();

    if (!this.stepping) this.snapHome();
    let moving = false;

    this.list.forEach((b, i) => {
      const body = ph.bodies[i];
      if (!body) return;
      if (b.mode === "home") {
        body.setNextKinematicTranslation(b.hp);
        body.setNextKinematicRotation(b.hq);
      } else if (b.mode === "return") {
        b.t += dt;
        const k = ease(Math.min(1, Math.max(0, (b.t - b.delay) / RETURN)));
        b.p.lerpVectors(b.fp, b.hp, k);
        b.q.slerpQuaternions(b.fq, b.hq, k);
        body.setNextKinematicTranslation(b.p);
        body.setNextKinematicRotation(b.q);
        if (k >= 1) b.mode = "home";
        moving = true;
      }
    });

    // Held brick: a damped spring pulls the grab point toward the cursor.
    const h = this.held;
    if (h) {
      const body = ph.bodies[h.i];
      const b = this.list[h.i];
      if (body) {
        const anchor = v.copy(h.local).applyQuaternion(b.q).add(b.p);
        const lv = body.linvel();
        const av = body.angvel();
        // Velocity of the grab point = body velocity + spin × lever arm.
        const arm = w.copy(anchor).sub(b.p);
        const vx = lv.x + av.y * arm.z - av.z * arm.y;
        const vy = lv.y + av.z * arm.x - av.x * arm.z;
        const vz = lv.z + av.x * arm.y - av.y * arm.x;
        const k = 140;
        const c = 14;
        const s = MASS * Math.min(dt, 1 / 30);
        body.applyImpulseAtPoint(
          {
            x: ((h.target.x - anchor.x) * k - vx * c) * s,
            y: ((h.target.y - anchor.y) * k - vy * c + GRAVITY * 0.85) * s,
            z: ((h.target.z - anchor.z) * k - vz * c) * s,
          },
          anchor,
          true,
        );
      }
      moving = true;
    }

    ph.step(Math.min(dt, 1 / 30));
    this.stepping = true;

    this.list.forEach((b, i) => {
      const body = ph.bodies[i];
      if (!b.kick || !body) return;
      if (b.mode === "free") {
        body.setLinvel(b.kick.lin, true);
        body.setAngvel(b.kick.ang, true);
      }
      b.kick = null;
      moving = true;
    });

    this.list.forEach((b, i) => {
      const body = ph.bodies[i];
      if (body && (b.mode === "free" || b.mode === "held")) {
        const t = body.translation();
        const r = body.rotation();
        b.p.set(t.x, t.y, t.z);
        b.q.set(r.x, r.y, r.z, r.w);
        if (!body.isSleeping()) moving = true;
        // Flung far out of sight: stop simulating it until it's called home.
        if (b.p.y < FLOOR_Y - 6) body.sleep();
      }
      const home = b.mode === "home";
      mesh.setMatrixAt(i, m4.compose(home ? b.hp : b.p, home ? b.hq : b.q, ONE));
    });
    mesh.instanceMatrix.needsUpdate = true;
    return moving;
  }

  /** When loose bricks that have settled should be called home (scene clock). */
  get homeAt() {
    return this.touched + REST;
  }
}
