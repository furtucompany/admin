import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/**
 * Live AletCloud addresses. AletCloud app hosting builds with buildpacks (`npm ci && npm run build`)
 * and does not pass app variables to the build, so a production build without VITE_* set gets these.
 * Local development reads .env (http://localhost:4100 and http://localhost:3100) instead.
 */
const PRODUCTION_DEFAULTS = {
  VITE_API_URL: "https://furtu-api.app.aletcloud.com",
  VITE_WEB_URL: "https://furtuweb.app.aletcloud.com",
} as const;
const REQUIRED_ENV = Object.keys(PRODUCTION_DEFAULTS) as (keyof typeof PRODUCTION_DEFAULTS)[];

/** Writes dist/build-env.json so server.mjs can put the same API and website origins in its CSP. */
function buildEnvFile(values: Record<string, string>): Plugin {
  return {
    name: "furtu-build-env",
    apply: "build",
    buildStart() {
      // in the build log, so a deploy shows which addresses went into the bundle
      process.stdout.write(`[furtu-admin] API ${values.VITE_API_URL} · website ${values.VITE_WEB_URL}\n`);
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "build-env.json",
        source: JSON.stringify({ apiUrl: values.VITE_API_URL, webUrl: values.VITE_WEB_URL }),
      });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const values: Record<string, string> = {};
  for (const name of REQUIRED_ENV) {
    let value = env[name];
    if (!value && command === "build" && mode === "production") {
      value = PRODUCTION_DEFAULTS[name];
      // Vite gives process.env priority over .env files when it inlines import.meta.env.
      process.env[name] = value;
    }
    values[name] = (value ?? "").replace(/\/+$/, "");
  }

  // VITE_* values are compiled into the bundle: fail the build, not the browser, when one is wrong.
  if (command === "build") {
    const bad = REQUIRED_ENV.filter((name) => !URL.canParse(values[name] ?? ""));
    if (bad.length > 0) throw new Error(`Set ${bad.join(" and ")} to absolute URLs (see .env.example).`);
  }

  return {
    plugins: [react(), buildEnvFile(values)],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    // The API only accepts browser requests from the admin origin it is configured with
    // (ADMIN_URL, http://localhost:5175 in development), so the port is fixed.
    server: { port: 5175, strictPort: true },
    preview: { port: 5175, strictPort: true },
    build: { target: "es2023", sourcemap: process.env.SOURCEMAP === "true" },
  };
});
