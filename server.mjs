#!/usr/bin/env node
/**
 * Локальный статический сервер для BlockSaga (только встроенные модули Node).
 * Запуск из корня репозитория: node BlockSaga/server.mjs
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const PORT = Number(process.env.PORT || process.argv[2] || 3456);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function send(res, code, body, headers = {}) {
  res.writeHead(code, { "Cache-Control": "no-store", ...headers });
  res.end(body);
}

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    let rel = decodeURIComponent(url.pathname);
    if (rel.includes("..")) return send(res, 400, "Bad path");
    if (rel === "/" || rel === "") rel = "/index.html";
    const filePath = path.join(ROOT, path.normalize(rel).replace(/^\//, ""));
    if (!filePath.startsWith(ROOT)) return send(res, 403, "Forbidden");
    fs.stat(filePath, (err, st) => {
      if (err || !st.isFile()) return send(res, 404, "Not found");
      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": type });
      fs.createReadStream(filePath)
        .on("error", () => {
          try {
            res.destroy();
          } catch (_) {}
        })
        .pipe(res);
    });
  } catch {
    send(res, 500, "Error");
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`BlockSaga: http://127.0.0.1:${PORT}/`);
});
