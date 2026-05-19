# Intake_Agent_Alpha

**Role:** Unstructured content ingestion and signal extraction  
**Model:** OpenAI GPT-4.1 (`AI_INTEGRATIONS_OPENAI_*`)  
**Trace operations:** `PARSE_JOB_SIGNALS`, `EXTRACT_SIGNALS`

## Input

- Job title, description, required skills (unstructured text)

## Output schema

```json
{
  "jobType": "fixed-price | hourly",
  "urgency": "STANDARD | URGENT | RUSH",
  "keyRequirements": ["string"],
  "matchedSkills": ["string"],
  "missingSkills": ["string"]
}
```

## Fallback

Keyword-based skill matching against `developer_profile` when the LLM is unavailable.
