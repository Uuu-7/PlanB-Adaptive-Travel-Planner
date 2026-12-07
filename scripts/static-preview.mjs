import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
const root = path.resolve("dist");
const prefix = "/PlanB-Adaptive-Travel-Planner/";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};
http
  .createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(
        new URL(req.url, "http://127.0.0.1").pathname,
      );
      if (!pathname.startsWith(prefix)) {
        res.writeHead(404).end();
        return;
      }
      const target = path.resolve(
        root,
        pathname.slice(prefix.length) || "index.html",
      );
      if (!target.startsWith(root + path.sep) && target !== root) {
        res.writeHead(403).end();
        return;
      }
      const data = await fs.readFile(target);
      res.writeHead(200, {
        "Content-Type":
          types[path.extname(target)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(4174, "127.0.0.1", () =>
    console.log("Static subpath preview: http://127.0.0.1:4174" + prefix),
  );
