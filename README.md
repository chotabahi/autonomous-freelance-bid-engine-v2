# autonomous-freelance-bid-engine-v2

# Skill-First Autonomous Freelance Bid Engine

> **#AISeekho 2026 — Google Antigravity Hackathon**
> **Challenge 1: Autonomous Content-to-Action Agent (Insight → Action System)**

| Field | Detail |
|---|---|
| **Team Name** | Team Muhammad Anees |
| **Team Lead** | Muhammad Anees |
| **Lead Developer** | Muhammad Faheem Khan |
| **Track** | Challenge 1 — Autonomous Content-to-Action Agent |
| **Submission Type** | Full-Stack Multi-Agent System with Mobile Companion |
| **Live API (judges)** | https://bid-engine-api-887318147960.us-central1.run.app |
| **GitHub** | https://github.com/chotabahi/autonomous-freelance-bid-engine-v2 |
| **Submission guide** | [SUBMISSION.md](./SUBMISSION.md) |

---

## Live production API

The backend is deployed on **Google Cloud Run** (project `aiseekho-challenge-1`, region `us-central1`).

| Endpoint | URL |
|----------|-----|
| Base | https://bid-engine-api-887318147960.us-central1.run.app |
| Health | `GET /api/healthz` |
| Run pipeline | `POST /api/bids` |
| List bids | `GET /api/bids` |
| Trace logs | `GET /api/logs` |

```bash
curl https://bid-engine-api-887318147960.us-central1.run.app/api/healthz
```

Web and mobile clients are configured to use this URL in production (see `artifacts/bid-engine/.env.production` and `artifacts/bid-engine-mobile/constants/api.ts`).

---

## 1. Executive Overview & Problem Statement

### The Problem: Freelancer Operational Inefficiency & Client Information Asymmetry

The global freelance marketplace suffers from a structural information asymmetry that costs skilled developers thousands of hours annually. The core dysfunction manifests in two compounding failure modes:

- **Client-Side Contradiction:** Clients routinely post job descriptions that describe large-scale, high-budget engagements while their verifiable platform history — historical spend, payment completion rate, and behavioral review patterns — tells a materially different story. A job post may declare a $10,000 budget while the client's total lifetime spend on the platform is $12.50. A freelancer bidding on this post is operating blind.

- **Freelancer-Side Inefficiency:** Skilled developers spend 30–40% of their active hours manually screening job posts, evaluating client credibility, cross-referencing their own skill stack against requirements, and drafting bespoke proposals — all before a single billable minute is earned. This is entirely undifferentiated, automatable labor.

### The Solution: An Autonomous Multi-Agent Bid Intelligence System

The **Skill-First Autonomous Freelance Bid Engine** eliminates this inefficiency entirely. It is a full-stack, multi-agent system that:

1. **Ingests** unstructured job post streams and parses them into machine-actionable signals via a dedicated Intake Agent.
2. **Evaluates** client credibility in real time using a **Contradiction Detection Engine** — cross-referencing declared budget against verified historical spend, client rating, and behavioral review patterns audited by **Gemini 2.5 Flash** (via Vertex AI).
3. **Executes** a deterministic 3-step action chain autonomously: committing an outbox transaction, drafting a tailored proposal, and surfacing the result to both the web dashboard and the mobile companion app.

The system does not assist the freelancer — it acts on their behalf, with full auditability via a trace log pipeline.

---

## 2. System Architecture & Tech Stack

### Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   CLIENT LAYER                       │
│   React + Vite Web App    │   Expo React Native App  │
│   (Bid Dashboard, Outbox, │   (Mobile Dashboard,     │
│    Analyzer, Audit Trail) │    Analyzer, Outbox,     │
│                           │    Audit Trail)          │
└───────────────────────────┴──────────────────────────┘
                            │
                     REST API (OpenAPI)
                            │
┌───────────────────────────▼──────────────────────────┐
│                    API LAYER                          │
│              Express 5 + TypeScript                   │
│         OpenAPI Contract → Orval Codegen              │
│                                                       │
│   ┌──────────────────────────────────────────────┐   │
│   │            AGENT ORCHESTRATOR               │   │
│   │  Intake → Audit/Gemini → Matching → Exec    │   │
│   └──────────────────────────────────────────────┘   │
└───────────────────────────┬──────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────┐
│                    DATA LAYER                         │
│         PostgreSQL + Drizzle ORM + Zod                │
│   outbox_bids │ trace_logs │ developer_profile        │
└─────────────────────────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────┐
│                  VERTEX AI LAYER                      │
│   Gemini 2.5 Flash — Behavioral Audit Agent           │
│   GPT-4.1 — Proposal Generation Agent                 │
└─────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| **Frontend (Web)** | React 19, Vite 7, TanStack Query, TypeScript 5.9 |
| **Frontend (Mobile)** | Expo SDK 54, Expo Router 6, React Native, TanStack Query |
| **Backend API** | Node.js 24, Express 5, TypeScript 5.9 |
| **API Contract** | OpenAPI 3.1, Orval codegen (Zod schemas + React Query hooks) |
| **Database** | PostgreSQL, Drizzle ORM, drizzle-zod |
| **AI — Behavioral Audit** | **Vertex AI · Gemini 2.5 Flash** (`@google/genai`) |
| **AI — Proposal Generation** | **Vertex AI · GPT-4.1** (via OpenAI-compatible endpoint) |
| **Monorepo** | pnpm workspaces, esbuild |
| **Deployment** | Google Cloud Run + Cloud SQL PostgreSQL (`aiseekho-challenge-1`) |
| **IDE** | Google Antigravity IDE (agent context in `.agents/`) |

### Vertex AI Integration

Two Vertex AI model endpoints are wired directly into the agent pipeline:

- **`Audit_Agent_Alpha`** calls `gemini-2.5-flash` to perform a structured behavioral audit of raw client review text. The model returns a structured JSON payload containing a `behavioralRiskLevel` (`LOW` | `MEDIUM` | `CRITICAL`) and a `behavioralSummary` narrative, which is persisted to the `outbox_bids` table and surfaced across both the web and mobile UIs.

- **`Execution_Agent_Omega`** calls `gpt-4.1` via a Vertex AI compatible OpenAI proxy to draft a technically grounded, skill-matched freelance proposal tailored to the specific job description and the developer's verified skill profile.

---

## 3. Agent Workflow & the 3-Step Action Chain

The orchestrator runs four agents in a deterministic pipeline on every job post submission. The pipeline is fully traced — every state transition is written to the `trace_logs` table.

```
JobInput ──► [Intake_Agent_Alpha] ──► [Audit_Agent_Alpha / Gemini 2.5 Flash]
                                            │
                               ┌────────────▼────────────┐
                               │  CONTRADICTION CHECK     │
                               │  declaredBudget vs       │
                               │  clientHistoricSpend     │
                               │  + Gemini Behavioral     │
                               │    Risk Assessment       │
                               └────────────┬────────────┘
                                            │
                               CRITICAL? ──►  REJECT_AND_LOG
                                            │
                               LOW_RISK? ──► [Matching_Agent_Beta]
                                                    │
                                         ┌──────────▼──────────┐
                                         │  matchScore ≥ 40%?  │
                                         └──────────┬──────────┘
                                                    │
                                         [Execution_Agent_Omega]
                                                    │
                                         ┌──────────▼──────────┐
                                         │  3-STEP ACTION CHAIN │
                                         └──────────────────────┘
```

### Layer 1 — Insight: Intake Agent Alpha

The `Intake_Agent_Alpha` ingests the raw, unstructured job description and extracts machine-actionable signals:

- **Job type classification** (fixed-price vs. hourly, new build vs. maintenance)
- **Urgency classification** (`STANDARD` | `URGENT` | `RUSH`)
- **Key requirement extraction** — normalises free-text skill mentions into a canonical list
- **Skill gap analysis** — cross-references extracted requirements against the developer's verified skill profile (`developer_profile` table)

### Layer 2 — Evaluation: Contradiction Detection Engine

The `Audit_Agent_Alpha` is the system's risk gate. It runs two parallel evaluations:

**Quantitative Contradiction Check:**
```
Contradiction Score = |declaredBudget - clientHistoricSpend| / declaredBudget

If Contradiction Score > 0.85 AND clientHistoricSpend < $50:
  → riskClassification = CRITICAL_CONTRADICTION_SUPPRESSED
  → agentDecision = REJECT_AND_LOG
```

**Gemini 2.5 Flash Behavioral Audit (Vertex AI):**

Raw client review history text is submitted to Gemini 2.5 Flash with a structured prompt that instructs the model to detect:
- Scope creep patterns and mid-project requirement escalation
- Delayed or disputed payment records
- Communication breakdown indicators
- Toxic or adversarial review language

The model returns a structured behavioral risk classification used to augment (or override) the quantitative risk score.

### Layer 3 — Action: The 3-Step Execution Chain

When the pipeline clears both the Contradiction Check and the Match Threshold, `Execution_Agent_Omega` fires the 3-step action chain:

**Step 1 — Outbox Transaction Commit**
The system writes a complete bid record to the `outbox_bids` table in PostgreSQL, including the full extracted signal set, match score, risk classification, behavioral audit result, and agent decision. This follows the Transactional Outbox pattern — the record is committed before any downstream action, ensuring durability.

**Step 2 — Tailored Proposal Draft**
`Execution_Agent_Omega` calls the Vertex AI GPT-4.1 endpoint with a composite prompt containing: the job description, extracted signals, the developer's verified skill and framework profile, and the match score. The model produces a technically grounded, personalised proposal that references specific matched skills and addresses detected gaps transparently.

**Step 3 — Frontend State Push**
The complete `AgentResult` payload — including decision, match score, risk classification, behavioral audit, extracted signals, and the full proposal — is returned synchronously to the calling client (web or mobile). Both interfaces immediately surface the result with full visual treatment: decision banners, risk badges, Gemini audit cards, skill match tags, and the rendered proposal text.

All three steps produce `trace_log` entries tagged with the responsible agent component, operation name, system message, and status code (`SUCCESS` | `HALT` | `WARN`).

---

## 4. The Google Antigravity IDE as a Skill Artifact

The entire system — backend, web frontend, mobile companion, database schema, OpenAPI contract, and agent pipeline — was designed, scaffolded, and iterated inside the **Google Antigravity IDE** (Replit Agentic Environment).

### Vibe Coding & Code Acceleration

The Antigravity IDE enabled the team to operate at a significantly higher velocity than traditional development workflows by eliminating the scaffolding tax. Rather than manually wiring pnpm workspace configurations, TypeScript project references, Express route handlers, Drizzle schema files, and React Query hook generation, the IDE's code acceleration layer generated production-correct implementations from high-level intent.

The full-stack architecture — spanning 7 workspace packages (`api-server`, `api-spec`, `api-zod`, `api-client-react`, `db`, `bid-engine` web, `bid-engine-mobile`) — was assembled and kept in sync across a single development session without context-switching between tools.

### Automated Workflow Planning

The Antigravity IDE generated structured implementation plans for each major feature milestone:

- **Agent pipeline wiring:** The IDE automatically decomposed the 4-agent orchestration into a sequenced task list, identified the correct insertion points in the Express route handler, and ensured each agent's output was correctly threaded into the next agent's context.
- **Database schema evolution:** When the Gemini behavioral audit fields (`behavioral_risk_level`, `behavioral_summary`) were added to the data model, the IDE planned the migration sequence: schema file update → `drizzle push` → OpenAPI spec update → `codegen` run → UI consumption — and executed each step in the correct dependency order.
- **Mobile companion scaffolding:** The full Expo React Native app (4 screens, shared API client, design token sync from the web app's CSS) was planned and written in a single parallel batch execution, with the IDE managing import resolution, type compatibility, and platform-specific rendering branches simultaneously.

### Trace Log Generation

The Antigravity IDE produced a development lifecycle trace that mirrors the application's own agent trace log system. Every significant architectural decision — agent boundary definitions, Contradiction Detection threshold calibration, Gemini prompt engineering, OpenAPI schema design — is captured as a reasoning trace in the session history, providing a complete audit trail of the system's design evolution.

This dual-layer tracing (IDE development trace + application runtime trace) gives the team a fully auditable record from first-principles architectural intent to deployed, running system.

---

## 5. API Reference & Mock Data Schemas

### Base URL

```
/api
```

### Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/bids` | Submit job post → run 4-agent pipeline |
| `GET` | `/api/bids` | List all bids in the outbox |
| `GET` | `/api/bids/stats` | Aggregated dashboard statistics |
| `GET` | `/api/bids/:id` | Get a single bid by ID |
| `DELETE` | `/api/bids/:id` | Delete a bid from the outbox |
| `GET` | `/api/logs` | List all agent trace log entries |
| `GET` | `/api/profile` | Get developer skill profile |
| `PUT` | `/api/profile` | Update developer skill profile |

---

### Example: Job Post Payload Containing a Contradiction

The following payload demonstrates a critical contradiction scenario — a declared budget of $15,000 against a client whose total verified platform spend is $4.50.

**Request — `POST /api/bids`**

```json
{
  "title": "Senior Full-Stack Developer — Enterprise SaaS Rebuild",
  "description": "We need an expert developer to completely rebuild our enterprise SaaS platform from scratch. This is a 6-month engagement requiring deep expertise in microservices, cloud infrastructure, and real-time data pipelines. Must be available full-time immediately.",
  "declaredBudget": 15000,
  "clientHistoricSpend": 4.50,
  "clientRating": 3.1,
  "clientStatus": "Unverified",
  "requiredSkills": ["Node.js", "React", "Kubernetes", "AWS", "PostgreSQL"],
  "clientReviewsText": "Client cancelled mid-project without payment. Kept asking for features not in scope. Very difficult to communicate with. Would not work with again."
}
```

**Contradiction Intercepted — Agent Pipeline Trace**

The `Audit_Agent_Alpha` detects:
- **Quantitative:** `|15000 - 4.50| / 15000 = 0.9997` — exceeds `0.85` threshold ✗
- **Gemini Behavioral Audit:** `behavioralRiskLevel = CRITICAL` — mid-project cancellation, scope creep, non-payment pattern detected ✗

**Response — `200 OK`**

```json
{
  "agentDecision": "REJECT_AND_LOG",
  "matchScore": 68,
  "riskClassification": "CRITICAL_CONTRADICTION_SUPPRESSED",
  "proposalStatus": null,
  "proposal": null,
  "reason": "Client financial contradiction detected. Declared budget $15,000 vs verified historic spend $4.50. Pipeline suppressed.",
  "bidId": 42,
  "behavioralRiskLevel": "CRITICAL",
  "behavioralSummary": "Client history indicates a pattern of mid-project cancellation, scope escalation beyond agreed terms, and payment disputes. Gemini behavioral audit classifies this engagement as high-risk. Bidding is not recommended.",
  "extractedSignals": {
    "jobType": "fixed-price",
    "urgency": "URGENT",
    "keyRequirements": ["Node.js", "React", "Kubernetes", "AWS", "PostgreSQL"],
    "matchedSkills": ["Node.js", "React", "PostgreSQL"],
    "missingSkills": ["Kubernetes", "AWS"]
  }
}
```

**Trace Log Entries Produced**

```json
[
  {
    "agentComponent": "Intake_Agent_Alpha",
    "operationExecuted": "PARSE_JOB_SIGNALS",
    "systemMessage": "Extracted 5 required skills. Urgency: URGENT. Job type: fixed-price. Matched 3/5 skills against developer profile.",
    "statusCode": "SUCCESS"
  },
  {
    "agentComponent": "Audit_Agent_Alpha",
    "operationExecuted": "CONTRADICTION_DETECTION",
    "systemMessage": "CRITICAL contradiction detected. Budget ratio: 0.9997. Threshold: 0.85. Gemini behavioral audit: CRITICAL. Pipeline halted.",
    "statusCode": "HALT"
  },
  {
    "agentComponent": "Audit_Agent_Alpha",
    "operationExecuted": "GEMINI_BEHAVIORAL_AUDIT",
    "systemMessage": "Gemini 2.5 Flash returned behavioralRiskLevel=CRITICAL. Mid-project cancellation and payment dispute patterns detected in client review corpus.",
    "statusCode": "SUCCESS"
  }
]
```

---

## Running the Project

### Prerequisites

- **Node.js 24** (LTS or current)
- **pnpm 9+** (`npm install -g pnpm`)
- **PostgreSQL** running locally on port 5432
- A database named `bid_engine` created in PostgreSQL

### Environment Setup

1. Copy the environment template:

```bash
cp .env.example .env
```

2. Edit `.env` and fill in your live API keys:

```env
# Express session signing (generate a strong random value)
SESSION_SECRET="change-me-to-a-long-random-secret"

# OpenAI-compatible API
AI_INTEGRATIONS_OPENAI_BASE_URL="https://api.openai.com/v1"
AI_INTEGRATIONS_OPENAI_API_KEY="your-openai-api-key"

# Native @google/genai SDK — Audit_Agent_Alpha (gemini-2.5-flash)
GEMINI_API_KEY="your-gemini-api-key"

# Local PostgreSQL
DATABASE_URL="postgresql://postgres:YourPassword@localhost:5432/bid_engine"

# API server port
PORT=8080
```

### Commands

```bash
# Install all workspace dependencies
pnpm install

# Push database schema to PostgreSQL
pnpm run db:push

# Start API server (port 8080)
pnpm run dev:api

# Start web dashboard (port 5000)
pnpm run dev:web

# Start mobile app (Expo — optional)
pnpm --filter @workspace/bid-engine-mobile run dev

# Run the Antigravity verification suite
pnpm run test:antigravity

# Full workspace typecheck
pnpm run typecheck

# Regenerate API client from OpenAPI spec
pnpm --filter @workspace/api-spec run codegen
```

### Quick start (evaluators — live API, no local setup)

```bash
# Health
curl https://bid-engine-api-887318147960.us-central1.run.app/api/healthz

# Run 4-agent pipeline
curl -X POST https://bid-engine-api-887318147960.us-central1.run.app/api/bids \
  -H "Content-Type: application/json" \
  -d '{"title":"Smoke Test","description":"Evaluator check","declaredBudget":2000,"clientHistoricSpend":1800,"clientRating":4.5,"requiredSkills":["C#","PostgreSQL"],"clientReviewsText":"Good client."}'
```

Full checklist: [SUBMISSION.md](./SUBMISSION.md)

### Quick start (local development)

```bash
git clone https://github.com/chotabahi/autonomous-freelance-bid-engine-v2.git
cd autonomous-freelance-bid-engine-v2
cp .env.example .env        # Fill in API keys
pnpm install
pnpm run check              # typecheck + antigravity + build
pnpm run dev:api            # Terminal 1 — API on :8080
pnpm run dev:web            # Terminal 2 — Web UI on :5000
```

### Cloud redeploy

See [deploy/GCP-DEPLOY.md](./deploy/GCP-DEPLOY.md) and `.\deploy\deploy-cloud-run.ps1`.

### GitHub push (team maintainers)

If `git push` fails with **403**, Git is using the wrong account. Fix:

```powershell
# Option A — sign in with GitHub CLI as chotabahi
gh auth login
gh auth setup-git
git push origin main

# Option B — one-time push with Personal Access Token (repo scope)
git push https://chotabahi:<YOUR_TOKEN>@github.com/chotabahi/autonomous-freelance-bid-engine-v2.git main
```

Never commit `.env` or `deploy/env.yaml`. Revoke any token shared in chat immediately.

---

## Project Structure

```
.
├── artifacts/
│   ├── api-server/          # Express 5 API + 4-agent orchestrator
│   ├── bid-engine/          # React + Vite web dashboard
│   └── bid-engine-mobile/   # Expo React Native mobile companion
├── lib/
│   ├── api-spec/            # OpenAPI 3.1 contract + Orval codegen config
│   ├── api-zod/             # Generated Zod validation schemas
│   ├── api-client-react/    # Generated TanStack Query hooks
│   └── db/                  # Drizzle ORM schema + migrations
└── scripts/                 # Shared utility scripts
```

---

## Hackathon Compliance

| Challenge 1 Requirement | Implementation |
|---|---|
| Autonomous agent that ingests content | `Intake_Agent_Alpha` parses unstructured job posts |
| Produces actionable insight | Contradiction Detection + Gemini behavioral risk score |
| Executes a multi-step action chain | 3-step chain: DB commit → Proposal draft → UI push |
| Uses Vertex AI / Google AI APIs | Gemini 2.5 Flash (behavioral audit), GPT-4.1 (proposal) |
| Built with Google Antigravity IDE | Full system designed and iterated in Google Antigravity IDE |
| Demonstrates end-to-end autonomy | Zero manual intervention from job post ingestion to proposal delivery |
| Auditability | Full trace log pipeline persisted to PostgreSQL, surfaced in UI |

---

*Generated for submission to #AISeekho 2026 — Google Antigravity Hackathon, Challenge 1.*
*Team Muhammad Anees · Muhammad Anees (Lead) · Muhammad Faheem Khan (Developer)*
