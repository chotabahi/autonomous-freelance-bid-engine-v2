/**
 * Local Antigravity verification trace — env bindings, Gemini SDK, API typecheck.
 * Run: pnpm run test:antigravity
 */
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as dotenv from "dotenv";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: path.join(root, ".env") });

const traces: { step: string; status: "SUCCESS" | "HALT" }[] = [];

function trace(step: string, ok: boolean, detail?: string) {
  traces.push({ step, status: ok ? "SUCCESS" : "HALT" });
  const tag = ok ? "SUCCESS" : "HALT";
  console.log(`[${tag}] ${step}${detail ? `: ${detail}` : ""}`);
  if (!ok) process.exit(1);
}

trace("LOAD_ENV", Boolean(process.env.SESSION_SECRET), "SESSION_SECRET");

const openAiBase = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL ?? "";
trace(
  "OPENAI_BASE_URL",
  openAiBase === "https://api.openai.com/v1",
  `expected https://api.openai.com/v1, got ${openAiBase || "(empty)"}`,
);

trace("GEMINI_API_KEY", Boolean(process.env.GEMINI_API_KEY?.trim()), "GEMINI_API_KEY");
trace("DATABASE_URL", Boolean(process.env.DATABASE_URL?.includes("bid_engine")), "DATABASE_URL");

const { GoogleGenAI } = await import("@google/genai");
const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });
trace("GEMINI_SDK_INIT", Boolean(client), "@google/genai");

console.log("\n--- Workspace library references ---");
execSync("pnpm run typecheck:libs", { cwd: root, stdio: "inherit" });

console.log("\n--- API server (Gemini orchestration) typecheck ---");
execSync("pnpm --filter @workspace/api-server run typecheck", {
  cwd: root,
  stdio: "inherit",
});

console.log("\n--- Web + mobile typecheck ---");
execSync(
  "pnpm --filter @workspace/bid-engine --filter @workspace/bid-engine-mobile run typecheck",
  { cwd: root, stdio: "inherit" },
);

console.log("\n--- Workspace package links ---");
for (const pkg of ["@workspace/db", "@workspace/api-zod", "@workspace/api-client-react"]) {
  execSync(`pnpm why ${pkg} --filter @workspace/api-server`, { cwd: root, stdio: "pipe" });
  trace(`LINK_${pkg.replace("@workspace/", "").toUpperCase()}`, true, pkg);
}

console.log("\n--- Antigravity trace summary ---");
for (const t of traces) {
  console.log(`  ${t.step} → ${t.status}`);
}
console.log("\nAntigravity verification complete.");
