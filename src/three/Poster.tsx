import Scene from "./Scene";

const zero = { get: () => 0, on: () => () => {} };

/** Renders the opening frame of the scene, centred on a transparent page. */
export function Poster() {
  document.documentElement.style.background = "transparent";
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <Scene
        t={zero}
        pointer={{ x: zero, y: zero }}
        intro={false}
        still
        onReady={() => ((window as Window & { posterReady?: boolean }).posterReady = true)}
      />
    </div>
  );
}
