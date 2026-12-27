import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

/**
 * PostCSS lives in postcss.config.js so the same pipeline runs for `vite build`
 * and for any external tool that reads the project config.
 *
 * The alias is resolved from this file's URL rather than __dirname, because the
 * config is ESM and __dirname does not exist there.
 */
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5203, strictPort: true },
});
