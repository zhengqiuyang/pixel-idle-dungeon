import http from "node:http";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";

const types = { html: "text/html", js: "text/javascript", css: "text/css", png: "image/png", webp: "image/webp", svg: "image/svg+xml", mp3: "audio/mpeg" };
const url = "http://127.0.0.1:8021/";
http.createServer(async (req, res) => {
  const path = new URL(req.url, url).pathname;
  const file = path === "/" ? "index.html" : path.slice(1);
  const type = types[file.split(".").pop()];
  if (!type || !/^(index\.html|(assets|css|js|vendor)\/[\w./-]+)$/.test(file) || file.includes("..")) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(8021, "127.0.0.1", () => {
  console.log("Ember Abyss - " + url + "  (Ctrl+C to stop)");
  if (process.argv.includes("--open") && process.platform === "win32") {
    execFile("explorer.exe", [url]);
  }
});
