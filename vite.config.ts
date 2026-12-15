import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

import { cloudflare } from "@cloudflare/vite-plugin";

// The MongoDB driver (worker/db.ts) pulls in tr46, which calls
// require("punycode/") (the npm package, not Node's built-in). In dev, Vite's
// pre-bundler leaves that as a bare require, which the Workers runtime doesn't
// have, so the dev server fails to start. This points it at the package, so
// it gets bundled in. (The production build already handles it.)
const punycodePackage = fileURLToPath(new URL("./node_modules/punycode/punycode.js", import.meta.url));
const bundlePunycode = {
  name: "bundle-punycode",
  resolveId: {
    order: "pre" as const,
    handler: (id: string) => (id === "punycode/" ? punycodePackage : null),
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cloudflare()],
  // Files served as they are at the site's root (the tab icon, the CV PDF).
  publicDir: "src/public",
  environments: {
    jasminehorvath_app: {
      optimizeDeps: { rolldownOptions: { plugins: [bundlePunycode] } },
    },
  },
})
