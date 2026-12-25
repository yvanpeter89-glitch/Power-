import http from "node:http";
import { readFileSync } from "node:fs";
import { getZones } from "./game/world.js";

const startTime = Date.now();
const globePage = readFileSync(new URL("../public/globe.html", import.meta.url));

export function startHealthServer(serviceName = "power-rpg-bot") {
  const port = Number(process.env.PORT || 3000);

  const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url || "/", "http://localhost");
    if (requestUrl.pathname === "/health" || requestUrl.pathname === "/") {
      const rssMb = Math.round(process.memoryUsage().rss / 1024 / 1024);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          service: serviceName,
          uptimeSec: Math.floor((Date.now() - startTime) / 1000),
          rssMb
        })
      );
      return;
    }
    if (requestUrl.pathname === "/globe") {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache"
      });
      res.end(globePage);
      return;
    }
    if (requestUrl.pathname === "/api/zones") {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=3600"
      });
      res.end(JSON.stringify(getZones()));
      return;
    }
    if (requestUrl.pathname === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`Health server listening on :${port}`);
  });

  return server;
}
