import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
// GitHub Pages serves project sites from a /<repo-name>/ sub-path.
// GITHUB_ACTIONS is set automatically on GitHub's runners; everywhere else we use "/".
const base = process.env.GITHUB_ACTIONS ? "/a-simple-3match-game/" : "/";

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: {
    // Accept requests from preview proxies / custom hosts (not just localhost)
    host: true,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
