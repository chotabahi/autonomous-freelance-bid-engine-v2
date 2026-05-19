import { useGetBidStats, getGetBidStatsQueryKey, useListBids, getListBidsQueryKey } from "@workspace/api-client-react";
import { asBids, asBidStats } from "@/lib/api-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Activity, Target, AlertTriangle, ShieldCheck, Zap, ArrowRight, XCircle, Brain } from "lucide-react";
import { Link } from "wouter";

const BEHAVIORAL_BADGE: Record<string, string> = {
  LOW: "text-emerald-500 border-emerald-500/30 bg-emerald-500/5",
  MEDIUM: "text-yellow-400 border-yellow-400/30 bg-yellow-400/5",
  CRITICAL: "text-destructive border-destructive/30 bg-destructive/5",
};

export default function Dashboard() {
  const { data: statsRaw, isLoading: statsLoading, isError: statsError } = useGetBidStats({ query: { queryKey: getGetBidStatsQueryKey() } });
  const { data: bidsRaw, isLoading: bidsLoading, isError: bidsError } = useListBids({ query: { queryKey: getListBidsQueryKey() } });

  const stats = asBidStats(statsRaw);
  const recentBids = asBids(bidsRaw).slice(0, 5);
  const apiError = statsError || bidsError;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-mono text-foreground uppercase">
            <span className="text-primary mr-2">&gt;</span>Operations_Overview
          </h1>
          <p className="text-muted-foreground mt-1">Real-time telemetrics for freelance bid operations.</p>
        </div>
        <Link href="/submit">
          <div className="inline-flex cursor-pointer">
            <Button data-testid="button-new-analysis" className="gap-2 font-mono" variant="default">
              <Zap className="h-4 w-4" />
              Init Analysis
            </Button>
          </div>
        </Link>
      </div>

      {apiError ? (
        <Card className="rounded-none border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 font-mono text-sm text-destructive">
            Unable to load dashboard data. Ensure the API is running and VITE_API_BASE_URL is set (see .env.development).
          </CardContent>
        </Card>
      ) : null}

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-28 w-full bg-muted/20" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <StatCard title="Total Analysed" value={stats.total} icon={Activity} />
          <StatCard title="Executed Bids" value={stats.executed} icon={Target} valueColor="text-primary" />
          <StatCard title="Rejected" value={stats.rejected} icon={XCircle} valueColor="text-muted-foreground" />
          <StatCard title="Avg Match Score" value={`${Number(stats.averageMatchScore ?? 0).toFixed(0)}%`} icon={Zap} />
          <StatCard title="Low Risk" value={stats.lowRisk} icon={ShieldCheck} valueColor="text-emerald-500" />
          <StatCard title="Critical Risk" value={stats.criticalContradiction} icon={AlertTriangle} valueColor="text-destructive" />
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-border/40 bg-card/50 backdrop-blur rounded-none">
          <CardHeader className="border-b border-border/40 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="font-mono text-lg font-medium">Recent Intelligence</CardTitle>
              <Link href="/outbox">
                <div className="text-xs text-primary hover:underline cursor-pointer flex items-center gap-1 font-mono">
                  View Outbox <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {bidsLoading ? (
              <div className="p-6 space-y-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full bg-muted/20" />)}
              </div>
            ) : recentBids.length > 0 ? (
              <div className="divide-y divide-border/40">
                {recentBids.map((bid) => {
                  const behavLevel = bid.behavioralRiskLevel ?? "N/A";
                  const behavBadgeClass = BEHAVIORAL_BADGE[behavLevel];
                  return (
                    <div key={bid.id} className="p-4 flex flex-col gap-2 hover:bg-muted/10 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="font-medium text-foreground line-clamp-1">{bid.jobTitle}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {format(new Date(bid.createdAt), "MMM dd, HH:mm:ss")}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="font-mono bg-background rounded-none text-xs">
                            Match: {Number(bid.matchScore ?? 0).toFixed(0)}%
                          </Badge>
                          <Badge variant={bid.agentDecision === "EXECUTE_BID_PIPELINE" ? "default" : "secondary"} className="font-mono text-xs rounded-none">
                            {bid.agentDecision === "EXECUTE_BID_PIPELINE" ? "EXECUTE" : "REJECT"}
                          </Badge>
                          {behavBadgeClass && (
                            <Badge variant="outline" className={`font-mono text-xs rounded-none gap-1 ${behavBadgeClass}`}>
                              <Brain className="h-3 w-3" />
                              {behavLevel}
                            </Badge>
                          )}
                        </div>
                      </div>
                      {bid.behavioralSummary && bid.behavioralRiskLevel !== "N/A" && (
                        <div className="text-xs font-mono text-muted-foreground/70 pl-0 line-clamp-1">
                          <span className="text-primary mr-1">[Gemini]</span>{bid.behavioralSummary}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground font-mono text-sm">
                No telemetry data available. Initiate an analysis.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/40 bg-card/50 backdrop-blur rounded-none">
          <CardHeader className="border-b border-border/40 pb-4">
            <CardTitle className="font-mono text-lg font-medium">System Status</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {[
              { label: "Intake Agent Alpha", status: "ONLINE" },
              { label: "Audit Agent Alpha", status: "ONLINE", gemini: true },
              { label: "Matching Agent Beta", status: "ONLINE" },
              { label: "Execution Agent Omega", status: "ONLINE" },
            ].map((agent) => (
              <div key={agent.label} className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {agent.gemini && <Brain className="h-3 w-3 text-primary shrink-0" />}
                  <span className="text-sm font-mono text-muted-foreground">{agent.label}</span>
                </div>
                <Badge variant="outline" className="text-emerald-500 border-emerald-500/20 bg-emerald-500/10 text-xs">ONLINE</Badge>
              </div>
            ))}
            <div className="pt-4 border-t border-border/40">
              <div className="flex justify-between items-end mb-2">
                <span className="text-xs font-mono text-muted-foreground">Pipeline Readiness</span>
                <span className="text-xs font-mono text-primary">100%</span>
              </div>
              <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full">
                <div className="h-full bg-primary w-full" />
              </div>
            </div>
            <div className="pt-2 border-t border-border/40 space-y-1">
              <div className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                <Brain className="h-3 w-3 text-primary" />
                Audit Agent powered by Gemini 2.5 Flash
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, valueColor = "text-foreground" }: { title: string; value: string | number; icon: React.ElementType; valueColor?: string }) {
  return (
    <Card className="border-border/40 bg-card/50 backdrop-blur rounded-none flex flex-col justify-between">
      <CardHeader className="p-4 pb-2">
        <CardDescription className="font-mono text-xs uppercase flex items-center justify-between text-muted-foreground">
          {title}
          <Icon className="h-4 w-4 opacity-50" />
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className={`text-2xl font-bold font-mono ${valueColor}`}>
          {value}
        </div>
      </CardContent>
    </Card>
  );
}
