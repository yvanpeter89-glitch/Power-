import http from "node:http";

const startTime = Date.now();

export function startHealthServer(serviceName = "power-rpg-bot") {
  const port = Number(process.env.PORT || 3000);

  const server = http.createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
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
    res.writeHead(404);
    res.end("Not found");
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`Health server listening on :${port}`);
  });

  return server;
}
