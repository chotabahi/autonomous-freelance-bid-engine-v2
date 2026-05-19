import { Router } from "express";
import { db } from "@workspace/db";
import { traceLogs } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/logs", async (_req, res) => {
  const logs = await db.select().from(traceLogs).orderBy(sql`${traceLogs.createdAt} desc`).limit(200);
  res.json(logs.map(l => ({ ...l, createdAt: l.createdAt.toISOString() })));
});

export default router;
