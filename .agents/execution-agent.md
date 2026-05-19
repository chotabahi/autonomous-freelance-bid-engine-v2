# Execution_Agent_Omega

**Role:** Proposal generation or pipeline suppression  
**Model:** OpenAI GPT-4.1 (`AI_INTEGRATIONS_OPENAI_*`)

## Execute path (match ≥ 40%, no halt)

1. **Outbox commit** — `outbox_bids` (PostgreSQL / Drizzle)  
2. **Proposal draft** — tailored technical proposal  
3. **Client push** — `AgentResult` to web / mobile

## Halt path

- `REJECT_AND_LOG` — no proposal; trace to `trace_logs`

## Trace operations

- `ORCHESTRATE_ACTION`, `GENERATE_PROPOSAL`, `WRITE_OUTBOX_TRANSACTION` → SUCCESS | HALT | WARN
