/**
 * The choreography, as data. Each keyframe is the scene's state at one point
 * on the page; the scene blends between neighbours as you scroll.
 *
 *   t = 0  opening        t = 1  name docked, intro read
 *   t = 2  work           t = 3  currently        t = 4  contact
 *
 * Positions are in screen terms so they hold at any window size:
 *   x, y   where the object's centre sits, from −1 (left/bottom) to 1 (right/top)
 *   f      the object's height as a share of the screen height
 */
export type Key = {
  x: number;
  y: number;
  f: number;
  /** Object's own turn, radians. */
  spin: number;
  /** Total twist from bottom slice to top slice, radians. */
  twist: number;
  /** Extra gap between slices, as a multiple of the slice height. */
  spread: number;
  /** How far the slices fly apart and tumble. 0 = assembled. */
  scatter: number;
  /** Camera's orbit around the object, radians. */
  orbit: number;
  /** Where the lighting has turned to, radians. */
  light: number;
  /** Overall brightness, 0–1. Low values sink it into the dark behind text. */
  dim: number;
};

const desktop: Key[] = [
  { x: 0.62, y: 0.02, f: 0.58, spin: -0.45, twist: 0.12, spread: 0, scatter: 0, orbit: 0, light: 0, dim: 1 },
  { x: 0.62, y: 0.0, f: 0.5, spin: 0.9, twist: 1.5, spread: 0.25, scatter: 0, orbit: 0.7, light: 1.5, dim: 1 },
  { x: 0.34, y: 0.0, f: 0.78, spin: 1.9, twist: 2.6, spread: 1.3, scatter: 0.9, orbit: 1.2, light: 2.6, dim: 0.3 },
  { x: 0.05, y: 0.0, f: 0.9, spin: 2.7, twist: 3.3, spread: 1.7, scatter: 1.5, orbit: 1.6, light: 3.4, dim: 0.18 },
  { x: 0.72, y: 0.02, f: 0.5, spin: 3.6, twist: 0.5, spread: 0.06, scatter: 0, orbit: 2.2, light: 4.4, dim: 0.95 },
];

// Phones: the object lives in the upper part of the screen, away from the text.
const mobile: Key[] = [
  { x: 0, y: 0.38, f: 0.36, spin: -0.45, twist: 0.12, spread: 0, scatter: 0, orbit: 0, light: 0, dim: 1 },
  { x: 0, y: 0.36, f: 0.38, spin: 0.9, twist: 1.5, spread: 0.3, scatter: 0, orbit: 0.7, light: 1.5, dim: 1 },
  { x: 0, y: 0.05, f: 0.72, spin: 1.9, twist: 2.6, spread: 1.3, scatter: 1.1, orbit: 1.2, light: 2.6, dim: 0.2 },
  { x: 0, y: 0.0, f: 0.82, spin: 2.7, twist: 3.3, spread: 1.7, scatter: 1.6, orbit: 1.6, light: 3.4, dim: 0.14 },
  // Contact: back together, small, beside the footer, as a sign-off.
  { x: 0.55, y: -0.6, f: 0.17, spin: 3.6, twist: 0.5, spread: 0.06, scatter: 0, orbit: 2.2, light: 4.4, dim: 0.85 },
];

/** Narrow screens (portrait phones) use the mobile choreography. Shared with CSS. */
export const isNarrow = (width: number, height: number) => width / height < 0.8;

const smooth = (v: number) => v * v * (3 - 2 * v);

/** The scene's state at timeline position t (0–4), eased between keyframes. */
export function sample(t: number, narrow: boolean, out: Key = { ...desktop[0] }): Key {
  const keys = narrow ? mobile : desktop;
  const c = Math.min(keys.length - 1, Math.max(0, t));
  const i = Math.min(keys.length - 2, Math.floor(c));
  const a = keys[i];
  const b = keys[i + 1];
  const k = smooth(c - i);
  for (const key in a) {
    const p = key as keyof Key;
    out[p] = a[p] + (b[p] - a[p]) * k;
  }
  return out;
}
