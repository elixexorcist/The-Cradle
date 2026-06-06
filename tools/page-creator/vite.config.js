import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { wikiApiPlugin } from "./server/wiki-api.js";

export default defineConfig({
  plugins: [react(), wikiApiPlugin()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
