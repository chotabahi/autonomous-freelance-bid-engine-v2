# Freelance Bid Engine — Agent Specification

## Core Architect & Lead Developer
**Muhammad Faheem Khan**
Certified Cloud Applied Generative AI Engineer (PIAIC)
Senior Developer — C#, ASP.NET, Python, FastAPI, PostgreSQL, SQL Server, AI/ML

---

## Agent Architecture

### Agent 1: Intake_Agent_Alpha
- **Model**: OpenAI GPT-4.1
- **Role**: Unstructured content ingestion and signal extraction
- **Input**: Raw job post (title, description, required skills)
- **Output**: `{ jobType, urgency, keyRequirements[], matchedSkills[], missingSkills[] }`
- **Fallback**: Keyword-based skill matching if LLM unavailable
- **Trace log**: `EXTRACT_SIGNALS` → SUCCESS / WARN

### Agent 2: Audit_Agent_Alpha
- **Model**: Google Gemini 2.5 Flash
- **Role**: Client behavioral risk auditor
- **Input**: `clientReviewsText` (raw historical reviews/feedback)
- **Output**: `{ behavioralRiskLevel: LOW|MEDIUM|CRITICAL, behavioralSummary: string }`
- **Logic**: Detects toxic behavior, scope creep, payment delays, fraud indicators
- **Escalation**: CRITICAL result triggers pipeline halt and rollback state
- **Trace log**: `BEHAVIORAL_AUDIT` → SUCCESS / HALT / WARN
- **Rollback trigger**: Logs `CONTRADICTION_CHECK` with "Halt: Source credibility or behavioral threat detected."

### Agent 3: Matching_Agent_Beta
- **Model**: Rule-based + Intake Agent output
- **Role**: Match scoring and contradiction detection
- **Input**: Extracted signals, budget, historic spend, client rating, Gemini result
- **Output**: `matchScore` (0-100%), `riskClassification` (LOW_RISK | CRITICAL_CONTRADICTION_SUPPRESSED)
- **Halt conditions**:
  - `declaredBudget > 1000 AND clientHistoricSpend < 100`
  - `clientRating < 2.0`
  - `behavioralRiskLevel === "CRITICAL"` (Gemini escalation)
- **Trace log**: `COMPUTE_MATCH_SCORE` → SUCCESS

### Agent 4: Execution_Agent_Omega
- **Model**: OpenAI GPT-4.1
- **Role**: Proposal generation or pipeline suppression
- **Input**: All upstream agent outputs
- **Output (execute)**: Full freelance proposal text, saved to `outbox_bids` PostgreSQL table
- **Output (halt)**: `REJECT_AND_LOG` decision, no proposal generated
- **Trace log**: `ORCHESTRATE_ACTION` / `GENERATE_PROPOSAL` / `WRITE_OUTBOX_TRANSACTION` → SUCCESS / HALT / WARN

---

## Data Flow

```
Job Post Input
    │
    ▼
[Intake_Agent_Alpha] → Extract signals (OpenAI)
    │
    ▼
[Audit_Agent_Alpha] → Behavioral audit (Gemini 2.5 Flash)
    │
    ▼
[Matching_Agent_Beta] → Score + contradiction check
    │
    ├─ CRITICAL → HALT → log rollback → return REJECT_AND_LOG
    │
    ▼
[Execution_Agent_Omega] → Generate proposal (OpenAI)
    │
    ▼
Save to PostgreSQL outbox_bids + trace_logs
    │
    ▼
Return AgentResult to frontend
```

---

## Persistence Layer
- `outbox_bids` — Saved proposals with match score, risk, behavioral audit, proposal text
- `trace_logs` — Per-agent operation log with component, operation, message, statusCode, timestamp
- `developer_profile` — Muhammad Faheem Khan's skill matrix for matching

---

## Hackathon Compliance: Google Antigravity Challenge 1

| Requirement | Implementation |
|---|---|
| Ingest unstructured input | Job post text + client review history |
| Extract key insights | Intake_Agent_Alpha signal extraction |
| Analyze implications | Matching_Agent_Beta contradiction logic |
| Generate recommended actions | Execution_Agent_Omega proposal |
| Simulate execution of action | Bid committed to PostgreSQL, outbox updated |
| Show resulting system state | Dashboard stats, Outbox, Audit Trail |
| Multiple agents | 4-agent pipeline (Intake → Audit → Match → Execute) |
| Traceable decision-making | trace_logs table, Audit Trail UI page |
| Google AI in core orchestration | Gemini 2.5 Flash as Audit_Agent_Alpha |
