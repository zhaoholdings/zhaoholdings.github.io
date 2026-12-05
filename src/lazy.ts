/**
 * Motion's animation features load after first paint. When they arrive, each
 * motion element is rebuilt and resets its motion values to their first-render
 * values, so anything that set values earlier must set them again.
 */
let markLoaded: () => void = () => {};

/** Resolves once the features have loaded and the elements have been rebuilt. */
export const featuresLoaded = new Promise<void>((resolve) => {
  markLoaded = () => requestAnimationFrame(() => resolve());
});

export const loadFeatures = () =>
  import("./features").then((m) => {
    markLoaded();
    return m.default;
  });
