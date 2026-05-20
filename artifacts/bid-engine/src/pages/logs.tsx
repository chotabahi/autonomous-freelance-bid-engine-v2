import { useListLogs, getListLogsQueryKey } from "@workspace/api-client-react";
import { asLogs } from "@/lib/api-data";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Activity, CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react";

const STATUS_CONFIG: Record<string, { color: string; icon: typeof CheckCircle }> = {
  SUCCESS: { color: "text-emerald-500 border-emerald-500/30 bg-emerald-500/5", icon: CheckCircle },
  HALT: { color: "text-destructive border-destructive/30 bg-destructive/5", icon: XCircle },
  RUNNING: { color: "text-primary border-primary/30 bg-primary/5", icon: Loader2 },
  WARN: { color: "text-yellow-500 border-yellow-500/30 bg-yellow-500/5", icon: AlertCircle },
};

// Color matrix: Cyan=Intake, Indigo=Audit/Gemini, Amber=Matching, Green=Execution
const AGENT_COLORS: Record<string, string> = {
  Intake_Agent_Alpha: "text-primary",
  Audit_Agent_Alpha: "text-indigo-400",
  Matching_Agent_Beta: "text-yellow-400",
  Execution_Agent_Omega: "text-emerald-400",
};

export default function Logs() {
  const { data: logsRaw, isLoading, isError } = useListLogs({ query: { queryKey: getListLogsQueryKey() } });
  const logs = asLogs(logsRaw);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-mono text-foreground uppercase">
          <span className="text-primary mr-2">&gt;</span>Audit_Trail
        </h1>
        <p className="text-muted-foreground mt-1">
          {logs ? `${logs.length} trace event${logs.length !== 1 ? "s" : ""} recorded.` : "Loading trace logs..."}
        </p>
      </div>

      {isError ? (
        <Card className="rounded-none border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 font-mono text-sm text-destructive">
            Unable to load audit trail. Check the Cloud Run API is reachable (GET /api/healthz).
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-14 w-full bg-muted/20 rounded-none" />)}
        </div>
      ) : logs.length === 0 ? (
        <Card className="rounded-none border-border/20 bg-muted/5">
          <CardContent className="p-16 flex flex-col items-center gap-3 text-center">
            <Activity className="h-10 w-10 text-muted-foreground/30" />
            <div className="font-mono text-muted-foreground text-sm">No trace events yet. Run the analyzer to generate logs.</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-1">
          {logs.map((log) => {
            const statusCfg = STATUS_CONFIG[log.statusCode] ?? STATUS_CONFIG["RUNNING"];
            const StatusIcon = statusCfg.icon;
            const agentColor = AGENT_COLORS[log.agentComponent] ?? "text-muted-foreground";

            return (
              <div
                key={log.id}
                data-testid={`log-entry-${log.id}`}
                className="flex items-start gap-4 p-3 border border-border/30 bg-card/30 hover:bg-muted/10 transition-colors font-mono text-xs"
              >
                <div className="text-muted-foreground/50 shrink-0 w-32 pt-0.5">
                  {format(new Date(log.createdAt), "HH:mm:ss.SSS")}
                </div>
                <div className={`shrink-0 pt-0.5 ${agentColor} w-48`}>{log.agentComponent}</div>
                <div className="shrink-0 text-muted-foreground w-44">{log.operationExecuted}</div>
                <div className="flex-1 text-foreground/80 min-w-0 truncate">{log.systemMessage}</div>
                <div className="shrink-0">
                  <Badge variant="outline" className={`text-xs rounded-none gap-1 ${statusCfg.color}`}>
                    <StatusIcon className="h-3 w-3" />
                    {log.statusCode}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
