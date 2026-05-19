# Agent Configurations: Freelance Bid Engine

## 1. The Intake Agent
**Role:** Content Extraction & Signal Identification
**Objective:** Ingest unstructured job posts (PDF/Text) and extract key metadata.
**Input Signals:**
- Technical Stack (e.g., ASP.NET, C#, SQL Server)
- Budget/Rate Range
- Project Urgency (Deadline signals)
- [cite_start]Client History (Review patterns) [cite: 46-49, 97-99]

## 2. The Matching & Reasoning Agent
**Role:** Strategy & Impact Analysis
**Objective:** Compare extracted signals against the developer's `SKILLS.md` profile.
**Reasoning Logic:**
- **Skill Alignment:** Calculate percentage match for core technical requirements.
- [cite_start]**Contradiction Detection:** Flag if a "High Budget" claim in the text contradicts low historical spend data [cite: 100-105].
- **Constraint Check:** Evaluate if the project deadline is feasible given current workload.

## 3. The Execution Agent
**Role:** Action Simulation & Outcome
**Objective:** Orchestrate the final 3-step action chain.
**Actions:**
- **Step 1:** Draft a technical proposal using matched skill evidence.
- **Step 2:** Execute a tool call to the `submit_bid_to_outbox` mock API.
- [cite_start]**Step 3:** Generate a notification for the mobile app dashboard [cite: 109-117].