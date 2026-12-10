// Zero-dependency production server for the built SPA in ./dist.
// Used where the host runs `npm start` (AletCloud app hosting builds with buildpacks: `npm ci`,
// `npm run build`, then `npm start`). The Docker image (for a VPS) uses Caddy with the same behaviour.
//   - listens on $PORT (default 8080) on every interface
//   - /assets/* is hashed build output: cached for a year, and a missing file is a real 404
//   - every other path serves the file if it exists, otherwise index.html (client routing),
//     revalidated on each load so a deploy is picked up right away
//   - security headers on every response; gzip for text when the client accepts it
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("./dist/", import.meta.url));
const PORT = Number(process.env.PORT) || 8080;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
};
const COMPRESSIBLE = /^(text\/|application\/(json|manifest\+json)|image\/svg)/;

// In-memory cache: the build output never changes while the process runs.
const cache = new Map();
async function load(path) {
  if (cache.has(path)) return cache.get(path);
  let entry = null;
  try {
    if ((await stat(path)).isFile()) {
      const body = await readFile(path);
      const type = TYPES[extname(path).toLowerCase()] ?? "application/octet-stream";
      const gz = COMPRESSIBLE.test(type) && body.length > 1024 ? gzipSync(body) : null;
      entry = { body, gz, type };
    }
  } catch {
    entry = null;
  }
  // only real files are kept: caching misses would let random URLs grow memory without limit
  if (entry) cache.set(path, entry);
  return entry;
}

function resolveSafe(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const full = normalize(join(ROOT, decoded));
  return full.startsWith(ROOT) || full + sep === ROOT ? full : null;
}

export function startServer(headers) {
  const server = createServer(async (req, res) => {
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const path = new URL(req.url ?? "/", "http://x").pathname;

    if (path === "/healthz") {
      res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" }).end("ok");
      return;
    }

    const isAsset = path.startsWith("/assets/");
    const target = resolveSafe(path);
    let file = target && !path.endsWith("/") ? await load(target) : null;
    if (!file && isAsset) {
      res.writeHead(404, { "Content-Type": "text/plain", "Cache-Control": "no-store" }).end("Not found");
      return;
    }
    if (!file) file = await load(join(ROOT, "index.html"));
    if (!file) {
      res.writeHead(500, { "Content-Type": "text/plain" }).end("Build output missing: run npm run build");
      return;
    }

    const useGz = file.gz && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
    const body = useGz ? file.gz : file.body;
    res.writeHead(200, {
      "Content-Type": file.type,
      "Content-Length": body.length,
      "Cache-Control": isAsset ? "public, max-age=31536000, immutable" : "no-cache",
      Vary: "Accept-Encoding",
      ...(useGz ? { "Content-Encoding": "gzip" } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : body);
  });

  server.listen(PORT, "0.0.0.0", () => console.log(`Serving ${ROOT} on :${PORT}`));
  const stop = () => server.close(() => process.exit(0));
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

// ── Furtu admin headers (same as the Caddyfile) ───────────────────────────────
// The API and website addresses this bundle was built with (vite.config.ts writes them to
// dist/build-env.json). API_ORIGIN / WEB_ORIGIN override them; STORAGE_ORIGIN is the object
// storage host(s) for uploaded photos, space-separated.
const origin = (url) => {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
};
let built = {};
try {
  built = JSON.parse(await readFile(join(ROOT, "build-env.json"), "utf8"));
} catch {
  console.warn("dist/build-env.json not found: run npm run build first");
}
const API_ORIGIN = origin(process.env.API_ORIGIN || process.env.VITE_API_URL || built.apiUrl);
const WEB_ORIGIN = origin(process.env.WEB_ORIGIN || process.env.VITE_WEB_URL || built.webUrl);
const STORAGE_ORIGIN = process.env.STORAGE_ORIGIN || "https://s3.aletcloud.com";

// The browser talks to the API compiled into the bundle. If the running app is given another
// address, the build did not see the variable: say so, because sign-in would then fail.
for (const [name, value, builtValue] of [
  ["VITE_API_URL", process.env.VITE_API_URL, built.apiUrl],
  ["VITE_WEB_URL", process.env.VITE_WEB_URL, built.webUrl],
]) {
  if (value && builtValue && origin(value) !== origin(builtValue)) {
    console.warn(`${name} is ${origin(value)} but this build was made for ${origin(builtValue)}. Rebuild with ${name} set at build time.`);
  }
}
if (built.apiUrl) console.log(`Built for API ${built.apiUrl} and website ${built.webUrl}`);

startServer({
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    // photos: uploads in the bucket, and the photos shipped with the website (/images/...)
    `img-src 'self' data: blob: ${STORAGE_ORIGIN} ${WEB_ORIGIN}`,
    "font-src 'self'",
    `connect-src 'self' ${API_ORIGIN}`,
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "object-src 'none'",
  ].join("; "),
  "Strict-Transport-Security": "max-age=31536000",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Robots-Tag": "noindex, nofollow",
});
