import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves project sites from /<repo-name>/.
// The deploy workflow sets VITE_BASE=/<repo-name>/ automatically.
// Locally (and for user/organisation sites) a relative base works everywhere,
// including when the page is opened with ?person=slug.
export default defineConfig({
  base: process.env.VITE_BASE || "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 700,
  },
});
