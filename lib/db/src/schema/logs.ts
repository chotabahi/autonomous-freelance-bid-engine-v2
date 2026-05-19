import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const traceLogs = pgTable("trace_logs", {
  id: serial("id").primaryKey(),
  agentComponent: text("agent_component").notNull(),
  operationExecuted: text("operation_executed").notNull(),
  systemMessage: text("system_message").notNull(),
  statusCode: text("status_code").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertLogSchema = createInsertSchema(traceLogs).omit({
  id: true,
  createdAt: true,
});
export type InsertLog = z.infer<typeof insertLogSchema>;
export type TraceLog = typeof traceLogs.$inferSelect;
