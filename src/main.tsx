import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { App, type Page } from "./App";
import "./styles.css";

const root = document.getElementById("root")!;
const page = (root.dataset.page === "404" ? "404" : "home") satisfies Page;

hydrateRoot(
  root,
  <StrictMode>
    <App page={page} />
  </StrictMode>,
);
