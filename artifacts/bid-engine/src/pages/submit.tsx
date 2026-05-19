import { useState } from "react";
import { useOrchestrateBid, getListBidsQueryKey, getGetBidStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Zap,
  AlertTriangle,
  ShieldCheck,
  CheckCircle,
  XCircle,
  ChevronRight,
  X,
  Loader2,
  FileTerminal,
  Brain,
} from "lucide-react";

type AgentResult = {
  agentDecision: string;
  matchScore: number;
  riskClassification: string;
  proposalStatus?: string | null;
  proposal?: string | null;
  reason?: string | null;
  bidId?: number | null;
  behavioralRiskLevel?: string | null;
  behavioralSummary?: string | null;
  extractedSignals: {
    jobType: string;
    urgency: string;
    keyRequirements: string[];
    matchedSkills: string[];
    missingSkills: string[];
  };
};

const BEHAVIORAL_RISK_CONFIG: Record<string, { color: string; label: string }> = {
  LOW: { color: "text-emerald-500 border-emerald-500/30 bg-emerald-500/5", label: "LOW" },
  MEDIUM: { color: "text-yellow-400 border-yellow-400/30 bg-yellow-400/5", label: "MEDIUM" },
  CRITICAL: { color: "text-destructive border-destructive/30 bg-destructive/5", label: "CRITICAL" },
  "N/A": { color: "text-muted-foreground border-border/40 bg-muted/5", label: "N/A" },
};

export default function Submit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const orchestrate = useOrchestrateBid();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [declaredBudget, setDeclaredBudget] = useState("");
  const [clientHistoricSpend, setClientHistoricSpend] = useState("");
  const [clientRating, setClientRating] = useState("");
  const [clientStatus, setClientStatus] = useState("Unverified");
  const [clientReviewsText, setClientReviewsText] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [result, setResult] = useState<AgentResult | null>(null);

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !requiredSkills.includes(trimmed)) {
      setRequiredSkills([...requiredSkills, trimmed]);
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setRequiredSkills(requiredSkills.filter((s) => s !== skill));
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !declaredBudget || !clientHistoricSpend || requiredSkills.length === 0) {
      toast({ title: "Validation Error", description: "Please fill in all required fields and add at least one skill.", variant: "destructive" });
      return;
    }

    orchestrate.mutate(
      {
        data: {
          title,
          description,
          declaredBudget: parseFloat(declaredBudget),
          clientHistoricSpend: parseFloat(clientHistoricSpend),
          clientRating: clientRating ? parseFloat(clientRating) : undefined,
          clientStatus: clientStatus || undefined,
          requiredSkills,
          clientReviewsText: clientReviewsText || undefined,
        },
      },
      {
        onSuccess: (data) => {
          setResult(data);
          queryClient.invalidateQueries({ queryKey: getListBidsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBidStatsQueryKey() });
        },
        onError: () => {
          toast({ title: "Pipeline Error", description: "Agent pipeline failed to execute.", variant: "destructive" });
        },
      }
    );
  };

  const isExecuted = result?.agentDecision === "EXECUTE_BID_PIPELINE";
  const behavCfg = BEHAVIORAL_RISK_CONFIG[result?.behavioralRiskLevel ?? "N/A"] ?? BEHAVIORAL_RISK_CONFIG["N/A"];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-mono text-foreground uppercase">
          <span className="text-primary mr-2">&gt;</span>Job_Analyzer
        </h1>
        <p className="text-muted-foreground mt-1">Submit a job post through the 4-agent intelligence pipeline.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-border/40 bg-card/50 backdrop-blur rounded-none">
            <CardHeader className="border-b border-border/40 pb-4">
              <CardTitle className="font-mono text-base font-medium flex items-center gap-2">
                <FileTerminal className="h-4 w-4 text-primary" />
                Job Intelligence Input
              </CardTitle>
              <CardDescription className="font-mono text-xs">Paste raw job post data for signal extraction.</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground uppercase" htmlFor="title">Job Title *</Label>
                <Input
                  id="title"
                  data-testid="input-job-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Expert API Engineer for Fintech Architecture"
                  className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                />
              </div>

              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground uppercase" htmlFor="description">Job Description *</Label>
                <Textarea
                  id="description"
                  data-testid="input-job-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Paste the full job description here..."
                  rows={5}
                  className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground uppercase" htmlFor="budget">Declared Budget ($) *</Label>
                  <Input
                    id="budget"
                    data-testid="input-declared-budget"
                    type="number"
                    value={declaredBudget}
                    onChange={(e) => setDeclaredBudget(e.target.value)}
                    placeholder="5000"
                    className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground uppercase" htmlFor="historicSpend">Client Historic Spend ($) *</Label>
                  <Input
                    id="historicSpend"
                    data-testid="input-client-historic-spend"
                    type="number"
                    value={clientHistoricSpend}
                    onChange={(e) => setClientHistoricSpend(e.target.value)}
                    placeholder="12.50"
                    className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground uppercase" htmlFor="rating">Client Rating (0-5)</Label>
                  <Input
                    id="rating"
                    data-testid="input-client-rating"
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={clientRating}
                    onChange={(e) => setClientRating(e.target.value)}
                    placeholder="4.2"
                    className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground uppercase" htmlFor="status">Client Status</Label>
                  <Input
                    id="status"
                    data-testid="input-client-status"
                    value={clientStatus}
                    onChange={(e) => setClientStatus(e.target.value)}
                    placeholder="Verified / Unverified"
                    className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground uppercase">Required Skills *</Label>
                <div className="flex gap-2">
                  <Input
                    data-testid="input-skill"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    placeholder="Type skill and press Enter..."
                    className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addSkill}
                    data-testid="button-add-skill"
                    className="rounded-none font-mono"
                  >
                    Add
                  </Button>
                </div>
                {requiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {requiredSkills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        data-testid={`badge-skill-${skill}`}
                        className="font-mono text-xs gap-1 pr-1 rounded-none"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(skill)}
                          className="ml-1 hover:text-destructive transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Gemini Behavioral Audit Field */}
              <Separator className="bg-border/30" />
              <div className="space-y-2">
                <Label className="font-mono text-xs text-muted-foreground uppercase flex items-center gap-2" htmlFor="clientReviews">
                  <Brain className="h-3.5 w-3.5 text-primary" />
                  Historical Client Reviews / Feedback
                  <span className="text-muted-foreground/50 normal-case">(Gemini audit)</span>
                </Label>
                <Textarea
                  id="clientReviews"
                  data-testid="input-client-reviews"
                  value={clientReviewsText}
                  onChange={(e) => setClientReviewsText(e.target.value)}
                  placeholder={`Paste raw client review history here for AI behavioral analysis...\n\nE.g. "Client kept changing requirements after we agreed on scope. Delayed final payment for 3 weeks. Did not respond to messages for days at a time."`}
                  rows={4}
                  className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary resize-none text-sm"
                />
                <p className="text-xs font-mono text-muted-foreground/60">
                  Gemini 2.5 Flash audits this text for toxic behavior, scope creep, and payment delays.
                </p>
              </div>
            </CardContent>
          </Card>

          <Button
            type="submit"
            disabled={orchestrate.isPending}
            data-testid="button-run-pipeline"
            className="w-full font-mono rounded-none gap-2"
          >
            {orchestrate.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running Agent Pipeline...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                Execute Intelligence Pipeline
              </>
            )}
          </Button>
        </form>

        {/* Result Panel */}
        <div className="space-y-4">
          {orchestrate.isPending && (
            <Card className="border-primary/20 bg-primary/5 rounded-none">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3 font-mono text-sm text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running 4-agent pipeline...
                </div>
                <div className="space-y-2 text-xs font-mono text-muted-foreground">
                  <div>[ INTAKE_AGENT_ALPHA ] → Extracting signals...</div>
                  <div>[ AUDIT_AGENT_ALPHA ] → Gemini behavioral audit...</div>
                  <div>[ MATCHING_AGENT_BETA ] → Computing match score...</div>
                  <div>[ EXECUTION_AGENT_OMEGA ] → Generating proposal...</div>
                </div>
              </CardContent>
            </Card>
          )}

          {result && (
            <>
              {/* Decision Banner */}
              <Card className={`rounded-none border ${isExecuted ? "border-emerald-500/30 bg-emerald-500/5" : "border-destructive/30 bg-destructive/5"}`}>
                <CardContent className="p-5 flex items-center gap-4">
                  {isExecuted ? (
                    <CheckCircle className="h-8 w-8 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-8 w-8 text-destructive shrink-0" />
                  )}
                  <div>
                    <div className={`font-mono font-bold text-lg ${isExecuted ? "text-emerald-500" : "text-destructive"}`}>
                      {result.agentDecision}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">
                      {result.reason ?? result.proposalStatus ?? "Pipeline complete"}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Metrics Row */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="rounded-none border-border/40 bg-card/50">
                  <CardContent className="p-4">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Match Score</div>
                    <div className="text-3xl font-bold font-mono text-foreground">{result.matchScore.toFixed(0)}%</div>
                    <Progress value={result.matchScore} className="mt-2 h-1.5" />
                  </CardContent>
                </Card>
                <Card className="rounded-none border-border/40 bg-card/50">
                  <CardContent className="p-4">
                    <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Risk Classification</div>
                    <Badge
                      variant={result.riskClassification === "LOW_RISK" ? "outline" : "destructive"}
                      className={`font-mono text-xs mt-1 ${result.riskClassification === "LOW_RISK" ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/10" : ""}`}
                      data-testid="badge-risk-classification"
                    >
                      {result.riskClassification === "LOW_RISK" ? (
                        <ShieldCheck className="h-3 w-3 mr-1" />
                      ) : (
                        <AlertTriangle className="h-3 w-3 mr-1" />
                      )}
                      {result.riskClassification}
                    </Badge>
                  </CardContent>
                </Card>
              </div>

              {/* Gemini Behavioral Audit Result */}
              {result.behavioralRiskLevel && result.behavioralRiskLevel !== "N/A" && (
                <Card className={`rounded-none border ${behavCfg.color.includes("destructive") ? "border-destructive/30" : behavCfg.color.includes("yellow") ? "border-yellow-400/30" : "border-emerald-500/30"} bg-card/50`}>
                  <CardHeader className="border-b border-border/40 pb-3 pt-4 px-5">
                    <CardTitle className="font-mono text-sm font-medium flex items-center gap-2">
                      <Brain className="h-4 w-4 text-primary" />
                      Gemini Behavioral Audit
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-muted-foreground uppercase">Behavioral Risk:</span>
                      <Badge variant="outline" className={`font-mono text-xs rounded-none ${behavCfg.color}`} data-testid="badge-behavioral-risk">
                        {behavCfg.label}
                      </Badge>
                    </div>
                    <p className="text-sm font-mono text-foreground/80 leading-relaxed" data-testid="text-behavioral-summary">
                      {result.behavioralSummary}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Extracted Signals */}
              <Card className="rounded-none border-border/40 bg-card/50">
                <CardHeader className="border-b border-border/40 pb-3 pt-4 px-5">
                  <CardTitle className="font-mono text-sm font-medium">Extracted Signals</CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-muted-foreground">Job Type:</span>
                      <span className="ml-2 text-foreground">{result.extractedSignals.jobType}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Urgency:</span>
                      <span className={`ml-2 ${result.extractedSignals.urgency === "URGENT" ? "text-destructive" : "text-foreground"}`}>
                        {result.extractedSignals.urgency}
                      </span>
                    </div>
                  </div>
                  <Separator className="bg-border/30" />
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-muted-foreground uppercase">Matched Skills</div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.extractedSignals.matchedSkills.map((s) => (
                        <Badge key={s} variant="outline" className="text-xs font-mono rounded-none text-emerald-500 border-emerald-500/30 bg-emerald-500/5">{s}</Badge>
                      ))}
                      {result.extractedSignals.matchedSkills.length === 0 && <span className="text-xs text-muted-foreground font-mono">None</span>}
                    </div>
                  </div>
                  {result.extractedSignals.missingSkills.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-mono text-muted-foreground uppercase">Skill Gaps</div>
                      <div className="flex flex-wrap gap-1.5">
                        {result.extractedSignals.missingSkills.map((s) => (
                          <Badge key={s} variant="outline" className="text-xs font-mono rounded-none text-destructive border-destructive/30 bg-destructive/5">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Proposal */}
              {result.proposal && (
                <Card className="rounded-none border-border/40 bg-card/50">
                  <CardHeader className="border-b border-border/40 pb-3 pt-4 px-5">
                    <CardTitle className="font-mono text-sm font-medium">Generated Proposal</CardTitle>
                  </CardHeader>
                  <CardContent className="p-5">
                    <div className="font-mono text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed" data-testid="text-proposal">
                      {result.proposal}
                    </div>
                  </CardContent>
                </Card>
              )}

              {result.bidId && (
                <Link href="/outbox">
                  <Button variant="outline" className="w-full rounded-none font-mono gap-2">
                    View in Outbox <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}
            </>
          )}

          {!result && !orchestrate.isPending && (
            <Card className="rounded-none border-border/20 bg-muted/5">
              <CardContent className="p-10 text-center">
                <div className="font-mono text-muted-foreground text-sm">
                  Pipeline output will appear here after execution.
                </div>
                <div className="font-mono text-muted-foreground/50 text-xs mt-2">
                  &gt; awaiting input...
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
