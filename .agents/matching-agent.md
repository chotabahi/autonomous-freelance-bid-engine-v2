# Matching_Agent_Beta

**Role:** Match scoring and contradiction detection  
**Model:** Rule-based (consumes Intake + Audit outputs)

## Halt conditions

- `declaredBudget > 1000` AND `clientHistoricSpend < 100`
- `clientRating < 2.0`
- `behavioralRiskLevel === "CRITICAL"`

## Output

- `matchScore` (0–100%)
- `riskClassification`: `LOW_RISK` | `CRITICAL_CONTRADICTION_SUPPRESSED`

## Trace

- `COMPUTE_MATCH_SCORE` → SUCCESS
