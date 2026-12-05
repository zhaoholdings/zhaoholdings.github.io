import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App, type Page } from "./App";
import { site, notFound } from "./content";

/** Used at build time only (scripts/prerender.mjs). */
export function render(page: Page) {
  return renderToString(
    <StrictMode>
      <App page={page} />
    </StrictMode>,
  );
}

export { site, notFound };
