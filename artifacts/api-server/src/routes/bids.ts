import { Router } from "express";
import { db } from "@workspace/db";
import { outboxBids, traceLogs } from "@workspace/db";
import { eq, avg, count, sql } from "drizzle-orm";
import { OrchestrateBidBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { GoogleGenAI } from "@google/genai";

const router = Router();

const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });

const DEVELOPER_SKILLS = ["C#", "ASP.NET", "SQL Server", "Python", "JavaScript", "TypeScript", "Entity Framework", "FastAPI", "PostgreSQL", "SQLite"];

async function logTrace(agentComponent: string, operationExecuted: string, systemMessage: string, statusCode: string) {
  await db.insert(traceLogs).values({ agentComponent, operationExecuted, systemMessage, statusCode });
}

async function auditClientBehaviorWithGemini(clientReviewsText: string): Promise<{ behavioralRiskLevel: string; behavioralSummary: string }> {
  const prompt = `You are a client behavioral risk auditor for a freelance platform. Analyze the following historical client reviews or feedback text and identify any patterns of: toxic behavior, scope creep, payment delays, or other red flags that would make this client high-risk to work with.

Client Reviews / Feedback:
"""
${clientReviewsText}
"""

Respond ONLY with valid JSON in this exact format:
{
  "behavioralRiskLevel": "LOW" | "MEDIUM" | "CRITICAL",
  "behavioralSummary": "A concise 1-2 sentence summary of the key behavioral findings."
}

Rules:
- CRITICAL: Clear evidence of payment refusals, abusive language, repeated scope creep complaints, or fraud indicators.
- MEDIUM: Some warning signs — delayed payments, unclear requirements, minor disputes.
- LOW: No significant red flags. Professional and straightforward engagement.`;

  try {
    const response = await genai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const text = response.text ?? "{}";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        behavioralRiskLevel: parsed.behavioralRiskLevel ?? "MEDIUM",
        behavioralSummary: parsed.behavioralSummary ?? "Behavioral audit inconclusive.",
      };
    }
    return { behavioralRiskLevel: "MEDIUM", behavioralSummary: "Behavioral audit returned unstructured response." };
  } catch (err) {
    return { behavioralRiskLevel: "MEDIUM", behavioralSummary: "Gemini behavioral audit unavailable — defaulting to MEDIUM risk." };
  }
}

router.get("/bids/stats", async (req, res) => {
  const [totals] = await db
    .select({
      total: count(),
      averageMatchScore: avg(outboxBids.matchScore),
    })
    .from(outboxBids);

  const [executed] = await db
    .select({ count: count() })
    .from(outboxBids)
    .where(eq(outboxBids.agentDecision, "EXECUTE_BID_PIPELINE"));

  const [rejected] = await db
    .select({ count: count() })
    .from(outboxBids)
    .where(eq(outboxBids.agentDecision, "REJECT_AND_LOG"));

  const [lowRisk] = await db
    .select({ count: count() })
    .from(outboxBids)
    .where(eq(outboxBids.riskClassification, "LOW_RISK"));

  const [critical] = await db
    .select({ count: count() })
    .from(outboxBids)
    .where(eq(outboxBids.riskClassification, "CRITICAL_CONTRADICTION_SUPPRESSED"));

  res.json({
    total: Number(totals?.total ?? 0),
    executed: Number(executed?.count ?? 0),
    rejected: Number(rejected?.count ?? 0),
    averageMatchScore: Number(totals?.averageMatchScore ?? 0),
    lowRisk: Number(lowRisk?.count ?? 0),
    criticalContradiction: Number(critical?.count ?? 0),
  });
});

router.get("/bids", async (_req, res) => {
  const bids = await db.select().from(outboxBids).orderBy(sql`${outboxBids.createdAt} desc`);
  res.json(bids.map(b => ({
    ...b,
    createdAt: b.createdAt.toISOString(),
  })));
});

router.get("/bids/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const [bid] = await db.select().from(outboxBids).where(eq(outboxBids.id, id));
  if (!bid) {
    res.status(404).json({ error: "Bid not found" });
    return;
  }
  res.json({ ...bid, createdAt: bid.createdAt.toISOString() });
});

router.delete("/bids/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const [bid] = await db.select().from(outboxBids).where(eq(outboxBids.id, id));
  if (!bid) {
    res.status(404).json({ error: "Bid not found" });
    return;
  }
  await db.delete(outboxBids).where(eq(outboxBids.id, id));
  res.status(204).send();
});

router.post("/bids", async (req, res) => {
  const parsed = OrchestrateBidBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { title, description, declaredBudget, clientHistoricSpend, requiredSkills, clientRating, clientStatus, clientReviewsText } = parsed.data;

  // AGENT 1: Intake Agent — extract signals via OpenAI
  await logTrace("Intake_Agent_Alpha", "EXTRACT_SIGNALS", `Processing job: ${title}`, "RUNNING");

  let extractedSignals = {
    jobType: "General",
    urgency: "Normal",
    keyRequirements: requiredSkills,
    matchedSkills: [] as string[],
    missingSkills: [] as string[],
  };

  try {
    const intakeRes = await openai.chat.completions.create({
      model: "gpt-4.1",
      max_completion_tokens: 1024,
      messages: [
        {
          role: "system",
          content: `You are the Intake Agent of a Freelance Bid Engine. Extract structured signals from a job post. Respond ONLY with valid JSON.`,
        },
        {
          role: "user",
          content: `Job Title: ${title}\nJob Description: ${description}\nRequired Skills: ${requiredSkills.join(", ")}\n\nExtract: jobType (short category like "Backend API", "Data Engineering"), urgency ("URGENT", "Normal", "Low"), keyRequirements (array of 3-5 key requirements), matchedSkills (from this developer's stack: ${DEVELOPER_SKILLS.join(", ")}), missingSkills (skills requested but not in developer's stack). Return JSON: { jobType, urgency, keyRequirements, matchedSkills, missingSkills }`,
        },
      ],
    });

    const content = intakeRes.choices[0]?.message?.content ?? "{}";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const p = JSON.parse(jsonMatch[0]);
      extractedSignals = {
        jobType: p.jobType ?? "General",
        urgency: p.urgency ?? "Normal",
        keyRequirements: p.keyRequirements ?? requiredSkills,
        matchedSkills: p.matchedSkills ?? [],
        missingSkills: p.missingSkills ?? [],
      };
    }
    await logTrace("Intake_Agent_Alpha", "EXTRACT_SIGNALS", `Signals extracted for: ${title}`, "SUCCESS");
  } catch {
    await logTrace("Intake_Agent_Alpha", "EXTRACT_SIGNALS", "LLM signal extraction failed, using fallback", "WARN");
    const matched = requiredSkills.filter(s => DEVELOPER_SKILLS.map(d => d.toLowerCase()).includes(s.toLowerCase()));
    const missing = requiredSkills.filter(s => !DEVELOPER_SKILLS.map(d => d.toLowerCase()).includes(s.toLowerCase()));
    extractedSignals.matchedSkills = matched;
    extractedSignals.missingSkills = missing;
  }

  // AGENT 2: Gemini Audit Agent — behavioral risk analysis
  let behavioralRiskLevel = "N/A";
  let behavioralSummary = "No client reviews provided for behavioral audit.";

  if (clientReviewsText && clientReviewsText.trim().length > 0) {
    await logTrace("Audit_Agent_Alpha", "BEHAVIORAL_AUDIT", `Initiating Gemini behavioral audit for: ${title}`, "RUNNING");
    const auditResult = await auditClientBehaviorWithGemini(clientReviewsText);
    behavioralRiskLevel = auditResult.behavioralRiskLevel;
    behavioralSummary = auditResult.behavioralSummary;
    await logTrace(
      "Audit_Agent_Alpha",
      "BEHAVIORAL_AUDIT",
      `Gemini audit complete. Risk: ${behavioralRiskLevel}. ${behavioralSummary}`,
      behavioralRiskLevel === "CRITICAL" ? "HALT" : "SUCCESS"
    );
  } else {
    await logTrace("Audit_Agent_Alpha", "BEHAVIORAL_AUDIT", "No client reviews text supplied — behavioral audit skipped.", "WARN");
  }

  // AGENT 3: Matching & Reasoning Agent
  await logTrace("Matching_Agent_Beta", "COMPUTE_MATCH_SCORE", `Analyzing match for: ${title}`, "RUNNING");

  const matchedCount = extractedSignals.matchedSkills.length;
  const totalRequested = requiredSkills.length;
  const matchScore = totalRequested > 0 ? (matchedCount / totalRequested) * 100 : 0;

  let riskClassification = "LOW_RISK";
  let contradictionScore = 0;

  // Quantitative Contradiction Check:
  // Contradiction Score = |declaredBudget - clientHistoricSpend| / declaredBudget
  // Triggers CRITICAL_CONTRADICTION_SUPPRESSED when Score > 0.85 AND clientHistoricSpend < 50
  if (declaredBudget > 0) {
    contradictionScore = Math.abs(declaredBudget - clientHistoricSpend) / declaredBudget;
  }
  if (contradictionScore > 0.85 && clientHistoricSpend < 50) {
    riskClassification = "CRITICAL_CONTRADICTION_SUPPRESSED";
  }
  // Low client rating override
  if (clientRating !== undefined && clientRating < 2.0) {
    riskClassification = "CRITICAL_CONTRADICTION_SUPPRESSED";
  }
  // Gemini behavioral CRITICAL escalation
  if (behavioralRiskLevel === "CRITICAL") {
    riskClassification = "CRITICAL_CONTRADICTION_SUPPRESSED";
  }

  await logTrace(
    "Matching_Agent_Beta",
    "COMPUTE_MATCH_SCORE",
    `Match score: ${matchScore.toFixed(1)}%, Contradiction score: ${contradictionScore.toFixed(4)}, Risk: ${riskClassification}`,
    "SUCCESS"
  );

  // AGENT 4: Execution Agent
  await logTrace("Execution_Agent_Omega", "ORCHESTRATE_ACTION", `Deciding action for: ${title}`, "RUNNING");

  if (riskClassification === "CRITICAL_CONTRADICTION_SUPPRESSED") {
    // Commit rollback state to trace logs per spec
    await logTrace(
      "Audit_Agent_Alpha",
      "CONTRADICTION_CHECK",
      "Halt: Source credibility or behavioral threat detected.",
      "HALT"
    );

    // Step 1 of action chain still fires for REJECT: commit the rejected bid to
    // outbox_bids so it appears in history, stats, and the Outbox screen.
    const rejectionReason = behavioralRiskLevel === "CRITICAL"
      ? `Gemini behavioral audit flagged CRITICAL risk. ${behavioralSummary}`
      : "Source credibility failure. Data contradiction detected between declared budget and historic client profile.";

    const [rejectedBid] = await db
      .insert(outboxBids)
      .values({
        jobTitle: title,
        jobDescription: description,
        matchScore,
        proposal: rejectionReason,
        riskClassification,
        agentDecision: "REJECT_AND_LOG",
        requiredSkills: requiredSkills.join(", "),
        declaredBudget,
        clientHistoricSpend,
        behavioralRiskLevel,
        behavioralSummary,
      })
      .returning();

    await logTrace(
      "Execution_Agent_Omega",
      "WRITE_OUTBOX_TRANSACTION",
      `Rejected bid logged to outbox. ID: ${rejectedBid?.id}`,
      "SUCCESS"
    );

    res.json({
      agentDecision: "REJECT_AND_LOG",
      matchScore,
      riskClassification,
      proposalStatus: null,
      proposal: null,
      reason: rejectionReason,
      bidId: rejectedBid?.id ?? null,
      behavioralRiskLevel,
      behavioralSummary,
      extractedSignals,
    });
    return;
  }

  // Generate proposal via OpenAI
  let proposal = `Dear Client,\n\nThank you for posting "${title}". Based on your requirements for ${requiredSkills.join(", ")}, I am confident in delivering a robust solution. My expertise in ${extractedSignals.matchedSkills.join(", ")} aligns closely with your needs.\n\nI look forward to discussing the project further.\n\nBest regards,\nMuhammad Faheem Khan`;

  try {
    const proposalRes = await openai.chat.completions.create({
      model: "gpt-4.1",
      max_completion_tokens: 2048,
      messages: [
        {
          role: "system",
          content: `You are the Execution Agent of a Freelance Bid Engine. You write concise, professional freelance proposals in the first person on behalf of Muhammad Faheem Khan, a senior developer specializing in C#, ASP.NET, SQL Server, Python, and AI/ML. Write in a confident, direct style. 3-4 paragraphs max.`,
        },
        {
          role: "user",
          content: `Write a compelling proposal for this job:\nTitle: ${title}\nDescription: ${description}\nRequired Skills: ${requiredSkills.join(", ")}\nMatched Skills: ${extractedSignals.matchedSkills.join(", ")}\nKey Requirements: ${extractedSignals.keyRequirements.join(", ")}\nBudget: $${declaredBudget}\nMatch Score: ${matchScore.toFixed(1)}%`,
        },
      ],
    });
    proposal = proposalRes.choices[0]?.message?.content ?? proposal;
    await logTrace("Execution_Agent_Omega", "GENERATE_PROPOSAL", "AI-generated proposal created successfully", "SUCCESS");
  } catch {
    await logTrace("Execution_Agent_Omega", "GENERATE_PROPOSAL", "LLM proposal generation failed, using template", "WARN");
  }

  const [savedBid] = await db
    .insert(outboxBids)
    .values({
      jobTitle: title,
      jobDescription: description,
      matchScore,
      proposal,
      riskClassification,
      agentDecision: "EXECUTE_BID_PIPELINE",
      requiredSkills: requiredSkills.join(", "),
      declaredBudget,
      clientHistoricSpend,
      behavioralRiskLevel,
      behavioralSummary,
    })
    .returning();

  await logTrace(
    "Execution_Agent_Omega",
    "WRITE_OUTBOX_TRANSACTION",
    `Bid saved to outbox. ID: ${savedBid?.id}`,
    "SUCCESS"
  );

  res.json({
    agentDecision: "EXECUTE_BID_PIPELINE",
    matchScore,
    riskClassification,
    proposalStatus: "DRAFTED_AND_COMMITTED",
    proposal,
    reason: null,
    bidId: savedBid?.id ?? null,
    behavioralRiskLevel,
    behavioralSummary,
    extractedSignals,
  });
});

export default router;
