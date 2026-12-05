/**
 * Motion tokens. Every animation on the site uses these and nothing else.
 * Mirrored as CSS variables in styles.css (--ease-settle, --dur-ui, …).
 */

/** Decelerates into place. For anything arriving. */
export const settle = [0.22, 1, 0.36, 1] as const;
/** Symmetric. For anything travelling between two states. */
export const move = [0.65, 0, 0.35, 1] as const;

export const dur = {
  micro: 0.16,
  ui: 0.32,
  reveal: 0.7,
} as const;

/** The distance content rises when it develops into view, in px. */
export const rise = 12;
