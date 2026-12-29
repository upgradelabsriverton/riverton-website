// Local preview of every built site: http://<center>-<mode>.localhost:8080/
// (*.localhost resolves to your own computer in modern browsers.)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif",
  ".xml": "application/xml", ".txt": "text/plain", ".json": "application/json", ".ico": "image/x-icon", ".yml": "text/yaml" };
const port = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
  const host = (req.headers.host || "").split(":")[0];
  const site = host.endsWith(".localhost") ? host.replace(/\.localhost$/, "") : "";
  const root = join("dist", site);
  let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(root, p);
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); } catch { if (!extname(file)) file += "/index.html"; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  } catch {
    const nf = await readFile(join(root, "404.html")).catch(() => "Not found");
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" }); res.end(nf);
  }
}).listen(port, () => console.log(`Previews: http://localhost:${port}/  (each site at http://<center>-<mode>.localhost:${port}/)`));
