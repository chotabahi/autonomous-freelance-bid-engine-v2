# Antigravity Agent Orchestration Context

Local multi-agent configuration for the **Skill-First Autonomous Freelance Bid Engine** (#AISeekho 2026). Evaluators and IDE agents should treat this folder as the canonical runtime context for the four-agent pipeline.

## Pipeline order

```
JobInput → Intake_Agent_Alpha → Audit_Agent_Alpha (Gemini) → Matching_Agent_Beta → Execution_Agent_Omega
```

## Context files

| File | Agent | Model / runtime |
|------|--------|-----------------|
| [intake-agent.md](./intake-agent.md) | Intake_Agent_Alpha | OpenAI GPT-4.1 |
| [audit-agent.md](./audit-agent.md) | Audit_Agent_Alpha | **Gemini 2.5 Flash** (`@google/genai`, `GEMINI_API_KEY`) |
| [matching-agent.md](./matching-agent.md) | Matching_Agent_Beta | Rule-based + upstream signals |
| [execution-agent.md](./execution-agent.md) | Execution_Agent_Omega | OpenAI GPT-4.1 |

## Environment bindings

| Variable | Used by |
|----------|---------|
| `GEMINI_API_KEY` | Audit_Agent_Alpha |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | Intake, Execution |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | Must be `https://api.openai.com/v1` for live API |
| `DATABASE_URL` | Drizzle / PostgreSQL persistence |
| `SESSION_SECRET` | Express session |

## Verification

```bash
pnpm run check          # typecheck + antigravity + api/web build
pnpm run db:push        # sync PostgreSQL schema
pnpm run dev:api
pnpm run check:full     # check + Expo static build (requires Metro)
```
