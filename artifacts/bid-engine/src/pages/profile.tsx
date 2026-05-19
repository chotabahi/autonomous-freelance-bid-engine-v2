import { useState, useEffect } from "react";
import { useGetProfile, useUpdateProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { asProfile } from "@/lib/api-data";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { UserCircle, X, Loader2, Save, PencilLine } from "lucide-react";

function TagEditor({
  label,
  values,
  onChange,
  placeholder,
  testId,
}: {
  label: string;
  values: string[];
  onChange: (vals: string[]) => void;
  placeholder: string;
  testId: string;
}) {
  const [input, setInput] = useState("");

  const add = () => {
    const trimmed = input.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
      setInput("");
    }
  };

  const remove = (val: string) => onChange(values.filter((v) => v !== val));

  return (
    <div className="space-y-2">
      <Label className="font-mono text-xs text-muted-foreground uppercase">{label}</Label>
      <div className="flex gap-2">
        <Input
          data-testid={`input-${testId}`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
          placeholder={placeholder}
          className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary text-sm"
        />
        <Button type="button" variant="outline" onClick={add} className="rounded-none font-mono shrink-0">Add</Button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {values.map((v) => (
            <Badge key={v} variant="secondary" className="font-mono text-xs rounded-none gap-1 pr-1">
              {v}
              <button type="button" onClick={() => remove(v)} className="ml-1 hover:text-destructive transition-colors">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Profile() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: profileRaw, isLoading, isError } = useGetProfile({ query: { queryKey: getGetProfileQueryKey() } });
  const profile = asProfile(profileRaw);
  const updateProfile = useUpdateProfile();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [frameworks, setFrameworks] = useState<string[]>([]);
  const [dataLayers, setDataLayers] = useState<string[]>([]);
  const [aiExperience, setAiExperience] = useState<string[]>([]);
  const [minHourlyRate, setMinHourlyRate] = useState("");
  const [currency, setCurrency] = useState("PKR");

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setSkills(profile.skills);
      setFrameworks(profile.frameworks);
      setDataLayers(profile.dataLayers);
      setAiExperience(profile.aiExperience);
      setMinHourlyRate(String(profile.minHourlyRate));
      setCurrency(profile.currency);
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate(
      {
        data: {
          name,
          skills,
          frameworks,
          dataLayers,
          aiExperience,
          minHourlyRate: parseFloat(minHourlyRate),
          currency,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
          setEditing(false);
          toast({ title: "Profile updated." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to update profile.", variant: "destructive" });
        },
      }
    );
  };

  const handleCancel = () => {
    if (profile) {
      setName(profile.name);
      setSkills(profile.skills);
      setFrameworks(profile.frameworks);
      setDataLayers(profile.dataLayers);
      setAiExperience(profile.aiExperience);
      setMinHourlyRate(String(profile.minHourlyRate));
      setCurrency(profile.currency);
    }
    setEditing(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-mono text-foreground uppercase">
            <span className="text-primary mr-2">&gt;</span>Developer_Profile
          </h1>
          <p className="text-muted-foreground mt-1">Skill matrix used by the Matching Agent for bid analysis.</p>
        </div>
        {!editing && !isLoading && (
          <Button
            variant="outline"
            className="font-mono rounded-none gap-2"
            data-testid="button-edit-profile"
            onClick={() => setEditing(true)}
          >
            <PencilLine className="h-4 w-4" /> Edit Profile
          </Button>
        )}
      </div>

      {isError ? (
        <Card className="rounded-none border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 font-mono text-sm text-destructive">
            Unable to load profile. Check API connectivity and .env.development.
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full bg-muted/20 rounded-none" />)}
        </div>
      ) : profile ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Identity */}
          <Card className="rounded-none border-border/40 bg-card/50">
            <CardHeader className="border-b border-border/40 pb-4">
              <CardTitle className="font-mono text-base font-medium flex items-center gap-2">
                <UserCircle className="h-4 w-4 text-primary" />
                Identity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {editing ? (
                <div className="space-y-2">
                  <Label className="font-mono text-xs text-muted-foreground uppercase">Name</Label>
                  <Input
                    data-testid="input-profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                  />
                </div>
              ) : (
                <div className="font-mono font-bold text-lg text-foreground">{profile.name}</div>
              )}

              <Separator className="bg-border/30" />

              <div className="space-y-2">
                <div className="text-xs font-mono text-muted-foreground uppercase">Min Hourly Rate</div>
                {editing ? (
                  <div className="flex gap-2">
                    <Input
                      data-testid="input-min-rate"
                      type="number"
                      value={minHourlyRate}
                      onChange={(e) => setMinHourlyRate(e.target.value)}
                      className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary"
                    />
                    <Input
                      data-testid="input-currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      placeholder="PKR"
                      className="font-mono bg-background/50 rounded-none border-border/50 focus:border-primary w-24"
                    />
                  </div>
                ) : (
                  <div className="font-mono text-primary font-bold">
                    {profile.minHourlyRate.toLocaleString()} {profile.currency} / hr
                  </div>
                )}
              </div>

              <Separator className="bg-border/30" />
              <div className="text-xs font-mono text-muted-foreground">
                Updated: {new Date(profile.updatedAt).toLocaleDateString()}
              </div>
            </CardContent>
          </Card>

          {/* Skills Matrix */}
          <Card className="rounded-none border-border/40 bg-card/50 lg:col-span-2">
            <CardHeader className="border-b border-border/40 pb-4">
              <CardTitle className="font-mono text-base font-medium">Skill Matrix</CardTitle>
              <CardDescription className="font-mono text-xs">These skills are matched against job requirements by Agent Beta.</CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-5">
              {editing ? (
                <>
                  <TagEditor label="Core Languages" values={skills} onChange={setSkills} placeholder="e.g. C#, Python" testId="skills" />
                  <Separator className="bg-border/30" />
                  <TagEditor label="Frameworks" values={frameworks} onChange={setFrameworks} placeholder="e.g. ASP.NET Core" testId="frameworks" />
                  <Separator className="bg-border/30" />
                  <TagEditor label="Data Layers" values={dataLayers} onChange={setDataLayers} placeholder="e.g. SQL Server" testId="data-layers" />
                  <Separator className="bg-border/30" />
                  <TagEditor label="AI / ML Experience" values={aiExperience} onChange={setAiExperience} placeholder="e.g. MCP, Agents" testId="ai-experience" />
                </>
              ) : (
                <>
                  <SkillSection label="Core Languages" items={profile.skills} color="text-primary border-primary/30 bg-primary/5" />
                  <Separator className="bg-border/30" />
                  <SkillSection label="Frameworks" items={profile.frameworks} color="text-purple-400 border-purple-400/30 bg-purple-400/5" />
                  <Separator className="bg-border/30" />
                  <SkillSection label="Data Layers" items={profile.dataLayers} color="text-emerald-400 border-emerald-400/30 bg-emerald-400/5" />
                  <Separator className="bg-border/30" />
                  <SkillSection label="AI / ML Experience" items={profile.aiExperience} color="text-yellow-400 border-yellow-400/30 bg-yellow-400/5" />
                </>
              )}
            </CardContent>
          </Card>

          {editing && (
            <div className="lg:col-span-3 flex gap-3">
              <Button
                onClick={handleSave}
                disabled={updateProfile.isPending}
                data-testid="button-save-profile"
                className="font-mono rounded-none gap-2"
              >
                {updateProfile.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Profile
              </Button>
              <Button variant="outline" onClick={handleCancel} className="font-mono rounded-none">Cancel</Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function SkillSection({ label, items, color }: { label: string; items: string[]; color: string }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-mono text-muted-foreground uppercase">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {(Array.isArray(items) ? items : []).map((item) => (
          <Badge key={item} variant="outline" className={`text-xs font-mono rounded-none ${color}`}>{item}</Badge>
        ))}
        {(!Array.isArray(items) || items.length === 0) && <span className="text-xs text-muted-foreground font-mono">None configured</span>}
      </div>
    </div>
  );
}
