# #AISeekho 2026 — Submission Checklist

**Team:** Muhammad Anees · **Lead Developer:** Muhammad Faheem Khan  
**Repository:** https://github.com/chotabahi/autonomous-freelance-bid-engine-v2

---

## Live demo (for judges) — verified May 2026

| Item | URL / command |
|------|----------------|
| **Production API (submit this URL)** | **https://bid-engine-api-887318147960.us-central1.run.app** |
| **Health check** | https://bid-engine-api-887318147960.us-central1.run.app/api/healthz → `{"status":"ok"}` |
| **Run pipeline** | `POST https://bid-engine-api-887318147960.us-central1.run.app/api/bids` |
| **GCP project** | `aiseekho-challenge-1` |
| **Cloud Run service** | `bid-engine-api` (`us-central1`, public, `--allow-unauthenticated`) |
| **Cloud SQL** | `bid-engine-pg` / database `bid_engine` |

### Quick verify (copy-paste)

```bash
curl https://bid-engine-api-887318147960.us-central1.run.app/api/healthz

curl -X POST https://bid-engine-api-887318147960.us-central1.run.app/api/bids \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Evaluator Smoke Test",
    "description": "Verify 4-agent pipeline.",
    "declaredBudget": 2000,
    "clientHistoricSpend": 1800,
    "clientRating": 4.8,
    "requiredSkills": ["C#", "PostgreSQL"],
    "clientReviewsText": "Professional client."
  }'
```

---

## Pre-submission checklist

### Code & quality

- [x] `pnpm run check` — typecheck, antigravity, db:push, api + web build
- [x] `pnpm run test:antigravity` — env + Gemini SDK + workspace links
- [x] Live `POST /api/bids` on Cloud Run — 4-agent pipeline + PostgreSQL persist
- [x] Web/mobile clients point at production API URL
- [x] `.env` and `deploy/env.yaml` **not** in git (secrets gitignored)

### Google Cloud

- [x] Cloud Run deployed with `--allow-unauthenticated`
- [x] Cloud SQL PostgreSQL (`bid-engine-pg`, database `bid_engine`)
- [x] Drizzle schema pushed (`outbox_bids`, `trace_logs`, `developer_profile`, …)
- [x] Env vars: `GEMINI_API_KEY`, `AI_INTEGRATIONS_*`, `SESSION_SECRET`, `DATABASE_URL`

### Hackathon compliance (Challenge 1)

- [x] Unstructured job post ingestion → **Intake_Agent_Alpha**
- [x] Insight / risk → **Audit_Agent_Alpha** (Gemini 2.5 Flash) + **Matching_Agent_Beta**
- [x] Action chain → **Execution_Agent_Omega** (outbox + proposal)
- [x] Trace logs in PostgreSQL + Audit Trail UI
- [x] Built with **Google Antigravity IDE** (see `.agents/` + `AGENTS.md`)

### GitHub

- [ ] Push latest commits to `main` (see README → GitHub auth)
- [ ] Confirm repo is public for evaluators
- [x] **Hackathon portal — paste production API URL:** `https://bid-engine-api-887318147960.us-central1.run.app`

### Full app on Cloud (judges — no local setup)

Open in a browser (dashboard + API + Cloud SQL on one host):

**https://bid-engine-api-887318147960.us-central1.run.app**

| Page | Path |
|------|------|
| Dashboard | `/` |
| Submit job | `/submit` |
| Outbox | `/outbox` |
| Audit trail | `/logs` |
| Profile | `/profile` |

Redeploy after code changes: `.\deploy\deploy-cloud-run.ps1` — see [deploy/GCP-DEPLOY.md](./deploy/GCP-DEPLOY.md).

---

## Local setup (developers only — not required for judging)

```bash
git clone https://github.com/chotabahi/autonomous-freelance-bid-engine-v2.git
cd autonomous-freelance-bid-engine-v2
cp .env.example .env
pnpm install
pnpm run db:push            # requires local PostgreSQL
pnpm run dev:api
pnpm run dev:web
```

---

## Agent context (evaluators)

Orchestration docs: [.agents/README.md](./.agents/README.md)
