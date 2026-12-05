import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App, type Page } from "./App";
import "./styles.css";

const root = document.getElementById("root")!;

if (new URLSearchParams(location.search).has("poster")) {
  // Build-time only (scripts/poster.mjs): one still frame of the 3D object.
  import("./three/Poster").then(({ Poster }) => createRoot(root).render(<Poster />));
} else {
  const page = (root.dataset.page === "404" ? "404" : "home") satisfies Page;
  hydrateRoot(
    root,
    <StrictMode>
      <App page={page} />
    </StrictMode>,
  );
}
