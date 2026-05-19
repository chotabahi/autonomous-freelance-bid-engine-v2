# Audit_Agent_Alpha

**Role:** Client behavioral risk auditor (Google Gemini native SDK)  
**Model:** `gemini-2.5-flash`  
**SDK:** `@google/genai`  
**Env:** `GEMINI_API_KEY` (required for live audit)

## Input

- `clientReviewsText` — raw historical reviews / feedback

## Output schema

```json
{
  "behavioralRiskLevel": "LOW | MEDIUM | CRITICAL",
  "behavioralSummary": "string"
}
```

## Escalation

- `CRITICAL` → pipeline halt, `REJECT_AND_LOG`, rollback trace `CONTRADICTION_CHECK`

## Trace operations

- `GEMINI_BEHAVIORAL_AUDIT` → SUCCESS | WARN  
- `CONTRADICTION_DETECTION` → HALT when budget vs spend or rating thresholds fail
