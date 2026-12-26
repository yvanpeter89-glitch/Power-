import http from "node:http";

const startTime = Date.now();

export function startHealthServer(serviceName = "power-rpg-bot") {
  const rawPort = Number(process.env.PORT || 3000);
  const port = Number.isInteger(rawPort) && rawPort > 0 ? rawPort : 3000;

  const server = http.createServer((req, res) => {
    const method = req.method || "GET";
    if (method !== "GET" && method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
      return;
    }

    const pathname = new URL(req.url || "/", "http://localhost").pathname;
    if (pathname === "/health" || pathname === "/") {
      const rssMb = Math.round(process.memoryUsage().rss / 1024 / 1024);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      if (method === "HEAD") {
        res.end();
        return;
      }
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

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "Not found" }));
  });

  server.on("error", (err) => {
    console.error(`Health server error on :${port}:`, err.message);
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`Health server listening on :${port}`);
  });

  return server;
}
