import { Router } from "express";
import { db } from "@workspace/db";
import { developerProfile } from "@workspace/db";
import { UpdateProfileBody } from "@workspace/api-zod";

const router = Router();

const DEFAULT_PROFILE = {
  name: "Muhammad Faheem Khan",
  skills: ["C#", "SQL", "Python", "JavaScript", "TypeScript"],
  frameworks: ["ASP.NET Core MVC", "Web API", "FastAPI", "Entity Framework"],
  dataLayers: ["SQL Server", "SQLite", "PostgreSQL"],
  aiExperience: ["Certified Cloud Applied Generative AI Engineer (PIAIC)", "Intelligent Agents", "Model Context Protocol (MCP)"],
  minHourlyRate: 2500,
  currency: "PKR",
};

router.get("/profile", async (_req, res) => {
  let [profile] = await db.select().from(developerProfile).limit(1);

  if (!profile) {
    const [created] = await db.insert(developerProfile).values({
      name: DEFAULT_PROFILE.name,
      skills: DEFAULT_PROFILE.skills.join(", "),
      frameworks: DEFAULT_PROFILE.frameworks.join(", "),
      dataLayers: DEFAULT_PROFILE.dataLayers.join(", "),
      aiExperience: DEFAULT_PROFILE.aiExperience.join(", "),
      minHourlyRate: DEFAULT_PROFILE.minHourlyRate,
      currency: DEFAULT_PROFILE.currency,
    }).returning();
    profile = created!;
  }

  res.json({
    id: profile.id,
    name: profile.name,
    skills: profile.skills.split(", ").filter(Boolean),
    frameworks: profile.frameworks.split(", ").filter(Boolean),
    dataLayers: profile.dataLayers.split(", ").filter(Boolean),
    aiExperience: profile.aiExperience.split(", ").filter(Boolean),
    minHourlyRate: profile.minHourlyRate,
    currency: profile.currency,
    updatedAt: profile.updatedAt.toISOString(),
  });
});

router.put("/profile", async (req, res) => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { name, skills, frameworks, dataLayers, aiExperience, minHourlyRate, currency } = parsed.data;

  let [existing] = await db.select().from(developerProfile).limit(1);

  if (!existing) {
    const [created] = await db.insert(developerProfile).values({
      name,
      skills: skills.join(", "),
      frameworks: frameworks.join(", "),
      dataLayers: dataLayers.join(", "),
      aiExperience: aiExperience.join(", "),
      minHourlyRate,
      currency,
    }).returning();
    existing = created!;
  } else {
    const [updated] = await db.update(developerProfile)
      .set({
        name,
        skills: skills.join(", "),
        frameworks: frameworks.join(", "),
        dataLayers: dataLayers.join(", "),
        aiExperience: aiExperience.join(", "),
        minHourlyRate,
        currency,
        updatedAt: new Date(),
      })
      .returning();
    existing = updated!;
  }

  res.json({
    id: existing.id,
    name: existing.name,
    skills: existing.skills.split(", ").filter(Boolean),
    frameworks: existing.frameworks.split(", ").filter(Boolean),
    dataLayers: existing.dataLayers.split(", ").filter(Boolean),
    aiExperience: existing.aiExperience.split(", ").filter(Boolean),
    minHourlyRate: existing.minHourlyRate,
    currency: existing.currency,
    updatedAt: existing.updatedAt.toISOString(),
  });
});

export default router;
