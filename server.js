// server.js
const express = require("express");
const client = require("prom-client");

const app = express();
const register = new client.Registry();

// --- Collect default system metrics ---
client.collectDefaultMetrics({ register });

// --- Custom metrics ---
const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_ms",
  help: "Duration of HTTP requests in ms",
  labelNames: ["method", "route", "status_code"],
  buckets: [50, 100, 200, 300, 400, 500, 1000] // ms
});
register.registerMetric(httpRequestDuration);

// --- Middleware for tracking each request ---
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    httpRequestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode)
      .observe(duration);
  });
  next();
});

// --- Example API routes ---
app.get("/", (req, res) => {
  res.send("🚀 Express.js + Prometheus + Grafana monitoring setup successful!");
});

app.get("/api/users", (req, res) => {
  res.json([{ id: 1, name: "Alice" }, { id: 2, name: "Bob" }]);
});

// --- Prometheus metrics endpoint ---
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`📊 Metrics available at http://localhost:${PORT}/metrics`);
});
