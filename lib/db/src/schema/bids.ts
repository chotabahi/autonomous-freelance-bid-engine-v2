import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const outboxBids = pgTable("outbox_bids", {
  id: serial("id").primaryKey(),
  jobTitle: text("job_title").notNull(),
  jobDescription: text("job_description").notNull().default(""),
  matchScore: real("match_score").notNull(),
  proposal: text("proposal").notNull(),
  riskClassification: text("risk_classification").notNull(),
  agentDecision: text("agent_decision").notNull(),
  requiredSkills: text("required_skills").notNull().default(""),
  declaredBudget: real("declared_budget").notNull().default(0),
  clientHistoricSpend: real("client_historic_spend").notNull().default(0),
  behavioralRiskLevel: text("behavioral_risk_level").notNull().default("N/A"),
  behavioralSummary: text("behavioral_summary").notNull().default("No behavioral audit performed."),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBidSchema = createInsertSchema(outboxBids).omit({
  id: true,
  createdAt: true,
});
export type InsertBid = z.infer<typeof insertBidSchema>;
export type Bid = typeof outboxBids.$inferSelect;
