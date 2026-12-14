import { createServer } from "node:http";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { extname } from "node:path";
import { createApi } from "./api.mjs";

const port = Number(process.env.PORT ?? 5210);
const dist = new URL("../dist/", import.meta.url);
const html = readFileSync(new URL("index.html", dist), "utf8").replace(
  "<head>",
  '<head><meta name="weekend-api" content="local">',
);
const types = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".txt": "text/plain",
};
const assets = new Map();
for (const file of readdirSync(dist, { recursive: true })) {
  if (Object.hasOwn(types, extname(file)))
    assets.set("/" + file.replaceAll("\\", "/"), new URL(file, dist));
}
mkdirSync(".local", { recursive: true });
const api = createApi(".local/polls.sqlite");
const app = createServer(async (req, res) => {
  try {
    const host = req.headers.host;
    if (
      !["localhost:" + port, "127.0.0.1:" + port].includes(host) ||
      (req.headers.origin && req.headers.origin !== "http://" + host)
    ) {
      res.writeHead(403).end();
      return;
    }
    const path = req.url.split("?")[0];
    if (path.startsWith("/api/")) return await api.handle(req, res);
    if (path === "/" || path === "/index.html")
      return res
        .writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        })
        .end(html);
    if (!assets.has(path)) return res.writeHead(404).end();
    const bytes = readFileSync(assets.get(path));
    res.writeHead(200, { "Content-Type": types[extname(path)] }).end(bytes);
  } catch {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});
app.on("close", api.close);
app.listen(port, "127.0.0.1", () =>
  console.log("Weekend Compass at http://127.0.0.1:" + port),
);
