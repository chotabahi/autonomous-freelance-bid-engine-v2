import type { Bid, TraceLog } from "@workspace/api-client-react";

/** Guards against non-JSON API responses (e.g. Vite HTML fallback). */
export function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value : [];
}

export function asBids(value: unknown): Bid[] {
  return asArray<Bid>(value);
}

export function asLogs(value: unknown): TraceLog[] {
  return asArray<TraceLog>(value);
}

export function asBidStats(value: unknown): {
  total: number;
  executed: number;
  rejected: number;
  averageMatchScore: number;
  lowRisk: number;
  criticalContradiction: number;
} | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Record<string, unknown>;
  if (typeof s.total !== "number") return null;
  return {
    total: s.total,
    executed: Number(s.executed ?? 0),
    rejected: Number(s.rejected ?? 0),
    averageMatchScore: Number(s.averageMatchScore ?? 0),
    lowRisk: Number(s.lowRisk ?? 0),
    criticalContradiction: Number(s.criticalContradiction ?? 0),
  };
}

export function asProfile(value: unknown): {
  id: number;
  name: string;
  skills: string[];
  frameworks: string[];
  dataLayers: string[];
  aiExperience: string[];
  minHourlyRate: number;
  currency: string;
  updatedAt: string;
} | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Record<string, unknown>;
  if (typeof p.name !== "string") return null;
  return {
    id: Number(p.id ?? 0),
    name: p.name,
    skills: asArray<string>(p.skills),
    frameworks: asArray<string>(p.frameworks),
    dataLayers: asArray<string>(p.dataLayers),
    aiExperience: asArray<string>(p.aiExperience),
    minHourlyRate: Number(p.minHourlyRate ?? 0),
    currency: String(p.currency ?? "PKR"),
    updatedAt: String(p.updatedAt ?? new Date().toISOString()),
  };
}
