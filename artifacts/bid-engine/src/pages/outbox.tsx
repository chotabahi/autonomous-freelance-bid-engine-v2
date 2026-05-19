import { useState } from "react";
import { useListBids, useDeleteBid, getListBidsQueryKey, getGetBidStatsQueryKey } from "@workspace/api-client-react";
import { asBids } from "@/lib/api-data";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Trash2, ChevronDown, ChevronUp, ShieldCheck, AlertTriangle, CheckCircle, XCircle, Briefcase, Brain } from "lucide-react";

const BEHAVIORAL_BADGE: Record<string, string> = {
  LOW: "text-emerald-500 border-emerald-500/30 bg-emerald-500/5",
  MEDIUM: "text-yellow-400 border-yellow-400/30 bg-yellow-400/5",
  CRITICAL: "text-destructive border-destructive/30 bg-destructive/5",
  "N/A": "text-muted-foreground border-border/40",
};

export default function Outbox() {
  const { data: bidsRaw, isLoading, isError } = useListBids({ query: { queryKey: getListBidsQueryKey() } });
  const bids = asBids(bidsRaw);
  const deleteBid = useDeleteBid();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const handleDelete = (id: number) => {
    deleteBid.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBidsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBidStatsQueryKey() });
          if (expandedId === id) setExpandedId(null);
          toast({ title: "Bid removed from outbox." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to delete bid.", variant: "destructive" });
        },
      }
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-mono text-foreground uppercase">
            <span className="text-primary mr-2">&gt;</span>Bid_Outbox
          </h1>
          <p className="text-muted-foreground mt-1">
            {bids ? `${bids.length} proposal${bids.length !== 1 ? "s" : ""} committed to outbox.` : "Loading outbox..."}
          </p>
        </div>
      </div>

      {isError ? (
        <Card className="rounded-none border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 font-mono text-sm text-destructive">
            Unable to load outbox. Check API connectivity and .env.development.
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full bg-muted/20 rounded-none" />)}
        </div>
      ) : bids.length === 0 ? (
        <Card className="rounded-none border-border/20 bg-muted/5">
          <CardContent className="p-16 flex flex-col items-center gap-3 text-center">
            <Briefcase className="h-10 w-10 text-muted-foreground/30" />
            <div className="font-mono text-muted-foreground text-sm">Outbox is empty. Run the analyzer to generate proposals.</div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {bids.map((bid) => {
            const isExpanded = expandedId === bid.id;
            const isExecuted = bid.agentDecision === "EXECUTE_BID_PIPELINE";
            const isLowRisk = bid.riskClassification === "LOW_RISK";
            const behavLevel = bid.behavioralRiskLevel ?? "N/A";
            const behavBadgeClass = BEHAVIORAL_BADGE[behavLevel] ?? BEHAVIORAL_BADGE["N/A"];

            return (
              <Card key={bid.id} data-testid={`card-bid-${bid.id}`} className="rounded-none border-border/40 bg-card/50 overflow-hidden">
                <div
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-muted/10 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : bid.id)}
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="font-medium text-foreground font-mono truncate">{bid.jobTitle}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {format(new Date(bid.createdAt), "MMM dd, yyyy HH:mm:ss")} &nbsp;·&nbsp; Budget: ${bid.declaredBudget.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <Badge variant="outline" className="font-mono text-xs rounded-none">
                      {Number(bid.matchScore ?? 0).toFixed(0)}% match
                    </Badge>
                    <Badge
                      variant={isExecuted ? "default" : "secondary"}
                      className="font-mono text-xs rounded-none gap-1"
                      data-testid={`badge-decision-${bid.id}`}
                    >
                      {isExecuted ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {isExecuted ? "EXECUTE" : "REJECT"}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`font-mono text-xs rounded-none gap-1 ${isLowRisk ? "text-emerald-500 border-emerald-500/30" : "text-destructive border-destructive/30"}`}
                    >
                      {isLowRisk ? <ShieldCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                      {isLowRisk ? "LOW_RISK" : "CRITICAL"}
                    </Badge>
                    {behavLevel !== "N/A" && (
                      <Badge
                        variant="outline"
                        className={`font-mono text-xs rounded-none gap-1 ${behavBadgeClass}`}
                        data-testid={`badge-behavioral-${bid.id}`}
                      >
                        <Brain className="h-3 w-3" />
                        {behavLevel}
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      data-testid={`button-delete-bid-${bid.id}`}
                      onClick={(e) => { e.stopPropagation(); handleDelete(bid.id); }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-border/40 p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-muted-foreground">Required Skills:</span>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {String(bid.requiredSkills ?? "").split(", ").filter(Boolean).map((s) => (
                            <Badge key={s} variant="outline" className="text-xs rounded-none font-mono">{s}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Client Historic Spend:</span>
                        <div className="text-foreground mt-1">${bid.clientHistoricSpend.toLocaleString()}</div>
                      </div>
                    </div>

                    {/* Behavioral Audit Summary */}
                    {bid.behavioralSummary && bid.behavioralRiskLevel !== "N/A" && (
                      <>
                        <Separator className="bg-border/30" />
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Brain className="h-3.5 w-3.5 text-primary" />
                            <span className="text-xs font-mono text-muted-foreground uppercase">Gemini Behavioral Audit</span>
                            <Badge variant="outline" className={`text-xs font-mono rounded-none ${behavBadgeClass}`}>{behavLevel}</Badge>
                          </div>
                          <p className="text-sm font-mono text-foreground/70 leading-relaxed" data-testid={`text-behavioral-summary-${bid.id}`}>
                            {bid.behavioralSummary}
                          </p>
                        </div>
                      </>
                    )}

                    {bid.jobDescription && (
                      <>
                        <Separator className="bg-border/30" />
                        <div>
                          <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Job Description</div>
                          <p className="text-sm text-foreground/70 font-mono leading-relaxed line-clamp-4">{bid.jobDescription}</p>
                        </div>
                      </>
                    )}

                    {bid.proposal && (
                      <>
                        <Separator className="bg-border/30" />
                        <div>
                          <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Generated Proposal</div>
                          <pre className="text-sm text-foreground/80 font-mono leading-relaxed whitespace-pre-wrap">{bid.proposal}</pre>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
