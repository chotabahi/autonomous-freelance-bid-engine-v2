import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();
const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(moduleDir, "public");
const hasWebUi = fs.existsSync(path.join(publicDir, "index.html"));

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

if (hasWebUi) {
  app.use(express.static(publicDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bid Engine API</title>
  <style>
    body { font-family: ui-monospace, monospace; background: #060d1b; color: #e2e8f0; padding: 2rem; max-width: 42rem; margin: 0 auto; }
    a { color: #38bdf8; }
    h1 { color: #38bdf8; font-size: 1.25rem; }
    code { background: #0f172a; padding: 0.15rem 0.4rem; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Skill-First Autonomous Freelance Bid Engine</h1>
  <p>API server is <strong>online</strong>. This URL hosts the REST API — not a browser UI unless the web build is deployed with it.</p>
  <ul>
    <li><a href="/api/healthz">/api/healthz</a> — health check</li>
    <li><a href="/api/bids">/api/bids</a> — bid outbox (GET)</li>
    <li><a href="/api/logs">/api/logs</a> — agent trace logs</li>
    <li><a href="/api/profile">/api/profile</a> — developer profile</li>
  </ul>
  <p>Run <code>POST /api/bids</code> with a job payload to execute the 4-agent pipeline (Gemini + OpenAI).</p>
</body>
</html>`);
  });
}

export default app;
