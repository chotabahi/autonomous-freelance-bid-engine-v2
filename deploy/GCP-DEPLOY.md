# Google Cloud Run — API Deployment Guide

**Project ID:** `aiseekho-challenge-1`  
**Region:** `us-central1`  
**Service:** `bid-engine-api`

## 1. Authenticate (one-time per machine)

```powershell
gcloud auth login
gcloud config set project aiseekho-challenge-1
gcloud config set run/region us-central1
```

Verify:

```powershell
gcloud auth list
gcloud config get-value project
```

## 2. Production secrets (`deploy/env.yaml`)

Copy the example and fill **live** values (never commit `deploy/env.yaml`):

```powershell
Copy-Item deploy\env.cloudrun.example.yaml deploy\env.yaml
```

| Variable | Notes |
|----------|--------|
| `SESSION_SECRET` | Same as local session signing secret |
| `DATABASE_URL` | **Must** use Cloud SQL socket (not `localhost`) — see below |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | `https://api.openai.com/v1` |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | Live OpenAI key |
| `GEMINI_API_KEY` | Live Gemini key for `@google/genai` |
| `PORT` | `8080` (Cloud Run sets this automatically) |

### Cloud SQL connection string

After instance `bid-engine-pg` exists:

```yaml
DATABASE_URL: "postgresql://postgres:Postgres%40123%21@/bid_engine?host=/cloudsql/aiseekho-challenge-1:us-central1:bid-engine-pg"
```

Deploy must include:

```text
--add-cloudsql-instances=aiseekho-challenge-1:us-central1:bid-engine-pg
```

## 3. Push schema to Cloud SQL (once)

```powershell
# Terminal 1 — Cloud SQL Auth Proxy
cloud-sql-proxy aiseekho-challenge-1:us-central1:bid-engine-pg --port 5433

# Terminal 2 — Drizzle push
$env:DATABASE_URL="postgresql://postgres:Postgres%40123%21@127.0.0.1:5433/bid_engine"
pnpm run db:push
```

## 4. Deploy to Cloud Run

Uses your repo **Dockerfile** (API + web UI). Builds once with `gcloud builds submit`, then deploys the image. The new revision gets **100% traffic** automatically (Console: “Serve this revision immediately”).

```powershell
.\deploy\deploy-cloud-run.ps1
```

Or manually:

```powershell
$IMAGE = "us-central1-docker.pkg.dev/aiseekho-challenge-1/cloud-run/bid-engine-api:latest"
gcloud builds submit . --tag $IMAGE --region us-central1
gcloud run deploy bid-engine-api `
  --image $IMAGE `
  --region us-central1 `
  --allow-unauthenticated `
  --env-vars-file deploy/env.yaml `
  --add-cloudsql-instances=aiseekho-challenge-1:us-central1:bid-engine-pg `
  --memory 1Gi `
  --port 8080
```

To deploy **without** sending traffic to the new revision yet, add `--no-traffic` to `gcloud run deploy`, then migrate traffic in the Console or with `gcloud run services update-traffic`.

## 5. Verify

```powershell
$url = gcloud run services describe bid-engine-api --region us-central1 --format "value(status.url)"
curl "$url/api/healthz"
```

Expected: `{"status":"ok"}` with HTTP **200**.

## Judge-facing URL

Use the Cloud Run URL as your **live API base**:

```text
https://bid-engine-api-XXXXX-uc.a.run.app
```

Health: `{URL}/api/healthz`  
Bids API: `{URL}/api/bids`
