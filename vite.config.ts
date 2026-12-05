import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import wasm from "vite-plugin-wasm";
import { fileURLToPath } from "node:url";

// User site (zhaoholdings.github.io) and the custom domain both serve from "/".
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss(), wasm()],
  resolve: {
    alias: {
      // Physics engine as a separate .wasm file rather than inlined text (see the shim).
      "@dimforge/rapier3d-compat": fileURLToPath(new URL("./src/three/rapier-shim.ts", import.meta.url)),
    },
  },
  build: { target: "es2022", cssMinify: true },
});
