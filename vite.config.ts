import { defineConfig } from "vite";

// Relative paths, so the built site works from a GitHub Pages sub-folder.
export default defineConfig({ base: "./", server: { port: 5173, strictPort: true } });
