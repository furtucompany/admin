/**
 * Build-time environment, validated once when the app loads. Vite inlines `import.meta.env`
 * at build time, so these are fixed per build (see the Dockerfile build args).
 */

function origin(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env (or pass it as a build arg).`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be an absolute URL, got "${value}".`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${name} must use http or https, got "${value}".`);
  }
  return value.replace(/\/+$/, "");
}

export const env = {
  /** Furtu API base URL, e.g. https://furtu-api.app.aletcloud.com */
  apiUrl: origin("VITE_API_URL"),
  /** Public website, e.g. https://furtuweb.app.aletcloud.com */
  webUrl: origin("VITE_WEB_URL"),
} as const;
