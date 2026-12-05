import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// User site (zhaoholdings.github.io) and the custom domain both serve from "/".
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss()],
  build: { target: "es2022", cssMinify: true },
});
