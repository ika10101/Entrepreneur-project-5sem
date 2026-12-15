// Local development server (no dependencies): `node server.js` then open http://localhost:3001
// Serves the static files and routes POST /api/apply to the same handler Vercel uses.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import handler from "./api/apply.js";

const root = fileURLToPath(new URL(".", import.meta.url));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json" };
const PORT = process.env.PORT || 3001;

http
  .createServer(async (req, res) => {
    const path = new URL(req.url, "http://x").pathname;

    if (path === "/api/apply") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { body = raw; }
      const vres = {
        status(code) { res.statusCode = code; return this; },
        setHeader: (k, v) => res.setHeader(k, v),
        json(obj) { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); return this; },
      };
      return handler({ method: req.method, body }, vres);
    }

    const file = normalize(join(root, path === "/" ? "index.html" : path));
    if (!file.startsWith(root) || file.includes("/api/") || file.endsWith("server.js")) {
      res.statusCode = 404; return res.end("Not found");
    }
    try {
      const data = await readFile(file);
      res.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
      res.end(data);
    } catch {
      res.statusCode = 404; res.end("Not found");
    }
  })
  .listen(PORT, () => console.log(`Job application form running at http://localhost:${PORT}`));
