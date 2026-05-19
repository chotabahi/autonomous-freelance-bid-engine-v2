import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import {
  useOrchestrateBid,
  getListBidsQueryKey,
  getGetBidStatsQueryKey,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

type AgentResult = {
  agentDecision: string;
  matchScore: number;
  riskClassification: string;
  proposal?: string | null;
  reason?: string | null;
  behavioralRiskLevel?: string | null;
  behavioralSummary?: string | null;
  extractedSignals: {
    jobType: string;
    urgency: string;
    matchedSkills: string[];
    missingSkills: string[];
  };
};

function FieldLabel({ label, required, colors }: { label: string; required?: boolean; colors: any }) {
  return (
    <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
      {label.toUpperCase()}{required ? " *" : ""}
    </Text>
  );
}

function Field({ children }: { children: React.ReactNode }) {
  return <View style={styles.field}>{children}</View>;
}

export default function AnalyzerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const orchestrate = useOrchestrateBid();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [historicSpend, setHistoricSpend] = useState("");
  const [rating, setRating] = useState("");
  const [clientStatus, setClientStatus] = useState("Unverified");
  const [reviews, setReviews] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [result, setResult] = useState<AgentResult | null>(null);

  const addSkill = () => {
    const t = skillInput.trim();
    if (t && !skills.includes(t)) {
      setSkills([...skills, t]);
      setSkillInput("");
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const removeSkill = (s: string) => {
    setSkills(skills.filter((x) => x !== s));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSubmit = () => {
    if (!title || !description || !budget || !historicSpend || skills.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setResult(null);

    orchestrate.mutate(
      {
        data: {
          title,
          description,
          declaredBudget: parseFloat(budget),
          clientHistoricSpend: parseFloat(historicSpend),
          clientRating: rating ? parseFloat(rating) : undefined,
          clientStatus: clientStatus || undefined,
          requiredSkills: skills,
          clientReviewsText: reviews || undefined,
        },
      },
      {
        onSuccess: (data: AgentResult) => {
          setResult(data);
          queryClient.invalidateQueries({ queryKey: getListBidsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBidStatsQueryKey() });
          Haptics.notificationAsync(
            data.agentDecision === "EXECUTE_BID_PIPELINE"
              ? Haptics.NotificationFeedbackType.Success
              : Haptics.NotificationFeedbackType.Warning
          );
        },
        onError: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        },
      }
    );
  };

  const isExecuted = result?.agentDecision === "EXECUTE_BID_PIPELINE";
  const behavColor =
    result?.behavioralRiskLevel === "LOW" ? colors.success :
    result?.behavioralRiskLevel === "MEDIUM" ? colors.warning :
    result?.behavioralRiskLevel === "CRITICAL" ? colors.destructive :
    colors.mutedForeground;

  const inputStyle = [styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }];
  const topPad = Platform.OS === "web" ? insets.top + 67 : 0;

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100, paddingTop: topPad }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.primary }]}>&gt; JOB_ANALYZER</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>4-agent intelligence pipeline</Text>
        </View>

        <View style={styles.formCard}>

          {/* Title */}
          <Field>
            <FieldLabel label="Job Title" required colors={colors} />
            <TextInput
              style={inputStyle}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Senior ASP.NET Developer"
              placeholderTextColor={colors.mutedForeground}
            />
          </Field>

          {/* Description */}
          <Field>
            <FieldLabel label="Job Description" required colors={colors} />
            <TextInput
              style={[inputStyle, { height: 100, textAlignVertical: "top" }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Paste full job description..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
            />
          </Field>

          {/* Budget / Spend */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <FieldLabel label="Budget ($)" required colors={colors} />
              <TextInput
                style={inputStyle}
                value={budget}
                onChangeText={setBudget}
                placeholder="5000"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldLabel label="Historic Spend ($)" required colors={colors} />
              <TextInput
                style={inputStyle}
                value={historicSpend}
                onChangeText={setHistoricSpend}
                placeholder="12.50"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Rating / Status */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <FieldLabel label="Client Rating" colors={colors} />
              <TextInput
                style={inputStyle}
                value={rating}
                onChangeText={setRating}
                placeholder="4.2"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldLabel label="Client Status" colors={colors} />
              <TextInput
                style={inputStyle}
                value={clientStatus}
                onChangeText={setClientStatus}
                placeholder="Verified"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
          </View>

          {/* Skills */}
          <Field>
            <FieldLabel label="Required Skills" required colors={colors} />
            <View style={styles.skillInputRow}>
              <TextInput
                style={[inputStyle, { flex: 1 }]}
                value={skillInput}
                onChangeText={setSkillInput}
                placeholder="Type skill + Add"
                placeholderTextColor={colors.mutedForeground}
                onSubmitEditing={addSkill}
                returnKeyType="done"
              />
              <TouchableOpacity
                onPress={addSkill}
                style={[styles.addBtn, { backgroundColor: colors.primaryDim, borderColor: colors.primary }]}
              >
                <Feather name="plus" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
            {skills.length > 0 && (
              <View style={styles.tagsRow}>
                {skills.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => removeSkill(s)}
                    style={[styles.tag, { backgroundColor: colors.secondary, borderColor: colors.border }]}
                  >
                    <Text style={[styles.tagText, { color: colors.foreground }]}>{s}</Text>
                    <Feather name="x" size={10} color={colors.mutedForeground} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </Field>

          {/* Gemini Reviews */}
          <Field>
            <View style={styles.geminiLabel}>
              <Feather name="cpu" size={12} color={colors.primary} />
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>CLIENT REVIEWS (GEMINI AUDIT)</Text>
            </View>
            <TextInput
              style={[inputStyle, { height: 80, textAlignVertical: "top" }]}
              value={reviews}
              onChangeText={setReviews}
              placeholder="Paste raw client review history for behavioral analysis..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={3}
            />
            <Text style={[styles.geminiHint, { color: colors.mutedForeground }]}>
              Gemini 2.5 Flash audits for toxic behavior, scope creep, payment delays
            </Text>
          </Field>

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={orchestrate.isPending || !title || !description || !budget || !historicSpend || skills.length === 0}
            style={[
              styles.submitBtn,
              {
                backgroundColor: orchestrate.isPending || !title ? colors.primaryDim : colors.primary,
                borderColor: colors.primary,
                opacity: (!title || !description || !budget || !historicSpend || skills.length === 0) ? 0.5 : 1,
              }
            ]}
          >
            {orchestrate.isPending ? (
              <ActivityIndicator size="small" color={colors.background} />
            ) : (
              <>
                <Feather name="zap" size={16} color={colors.background} />
                <Text style={[styles.submitText, { color: colors.background }]}>Execute Intelligence Pipeline</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Pipeline trace while loading */}
          {orchestrate.isPending && (
            <View style={[styles.traceBox, { backgroundColor: colors.surface, borderColor: colors.primaryDim }]}>
              {[
                "[ INTAKE_AGENT_ALPHA ] → Extracting signals...",
                "[ AUDIT_AGENT_ALPHA ] → Gemini behavioral audit...",
                "[ MATCHING_AGENT_BETA ] → Computing match score...",
                "[ EXECUTION_AGENT_OMEGA ] → Generating proposal...",
              ].map((line, i) => (
                <Text key={i} style={[styles.traceText, { color: colors.mutedForeground }]}>{line}</Text>
              ))}
            </View>
          )}
        </View>

        {/* Result */}
        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: isExecuted ? colors.success : colors.destructive }]}>
            {/* Decision banner */}
            <View style={[styles.decisionBanner, { backgroundColor: isExecuted ? colors.successDim : colors.destructiveDim }]}>
              <Feather
                name={isExecuted ? "check-circle" : "x-circle"}
                size={20}
                color={isExecuted ? colors.success : colors.destructive}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.decisionText, { color: isExecuted ? colors.success : colors.destructive }]}>
                  {result.agentDecision}
                </Text>
                {result.reason && (
                  <Text style={[styles.decisionReason, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {result.reason}
                  </Text>
                )}
              </View>
            </View>

            {/* Metrics */}
            <View style={[styles.metricsRow, { borderBottomColor: colors.border }]}>
              <View style={styles.metricItem}>
                <Text style={[styles.metricValue, { color: colors.foreground }]}>{result.matchScore.toFixed(0)}%</Text>
                <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>MATCH SCORE</Text>
              </View>
              <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />
              <View style={styles.metricItem}>
                <View style={[
                  styles.riskBadge,
                  {
                    backgroundColor: result.riskClassification === "LOW_RISK" ? colors.successDim : colors.destructiveDim,
                    borderColor: result.riskClassification === "LOW_RISK" ? colors.success : colors.destructive,
                  }
                ]}>
                  <Feather
                    name={result.riskClassification === "LOW_RISK" ? "shield" : "alert-triangle"}
                    size={12}
                    color={result.riskClassification === "LOW_RISK" ? colors.success : colors.destructive}
                  />
                  <Text style={[styles.riskBadgeText, { color: result.riskClassification === "LOW_RISK" ? colors.success : colors.destructive }]}>
                    {result.riskClassification === "LOW_RISK" ? "LOW RISK" : "CRITICAL"}
                  </Text>
                </View>
                <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>RISK</Text>
              </View>
            </View>

            {/* Gemini Behavioral Audit */}
            {result.behavioralRiskLevel && result.behavioralRiskLevel !== "N/A" && (
              <View style={[styles.behavSection, { borderBottomColor: colors.border }]}>
                <View style={styles.behavHeader}>
                  <Feather name="cpu" size={13} color={colors.primary} />
                  <Text style={[styles.behavTitle, { color: colors.foreground }]}>Gemini Behavioral Audit</Text>
                  <View style={[styles.behavBadge, { borderColor: behavColor }]}>
                    <Text style={[styles.behavBadgeText, { color: behavColor }]}>{result.behavioralRiskLevel}</Text>
                  </View>
                </View>
                <Text style={[styles.behavSummary, { color: colors.mutedForeground }]}>{result.behavioralSummary}</Text>
              </View>
            )}

            {/* Signals */}
            <View style={[styles.signalSection, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionMini, { color: colors.mutedForeground }]}>EXTRACTED SIGNALS</Text>
              <View style={styles.signalRow}>
                <Text style={[styles.signalKey, { color: colors.mutedForeground }]}>Job Type:</Text>
                <Text style={[styles.signalVal, { color: colors.foreground }]}>{result.extractedSignals.jobType}</Text>
              </View>
              <View style={styles.signalRow}>
                <Text style={[styles.signalKey, { color: colors.mutedForeground }]}>Urgency:</Text>
                <Text style={[styles.signalVal, { color: result.extractedSignals.urgency === "URGENT" ? colors.destructive : colors.foreground }]}>
                  {result.extractedSignals.urgency}
                </Text>
              </View>
              {result.extractedSignals.matchedSkills.length > 0 && (
                <View>
                  <Text style={[styles.signalKey, { color: colors.mutedForeground, marginBottom: 4 }]}>Matched:</Text>
                  <View style={styles.tagsRow}>
                    {result.extractedSignals.matchedSkills.map((s) => (
                      <View key={s} style={[styles.tag, { backgroundColor: colors.successDim, borderColor: colors.success }]}>
                        <Text style={[styles.tagText, { color: colors.success }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              {result.extractedSignals.missingSkills.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Text style={[styles.signalKey, { color: colors.mutedForeground, marginBottom: 4 }]}>Gaps:</Text>
                  <View style={styles.tagsRow}>
                    {result.extractedSignals.missingSkills.map((s) => (
                      <View key={s} style={[styles.tag, { backgroundColor: colors.destructiveDim, borderColor: colors.destructive }]}>
                        <Text style={[styles.tagText, { color: colors.destructive }]}>{s}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            {/* Proposal */}
            {result.proposal && (
              <View style={styles.proposalSection}>
                <Text style={[styles.sectionMini, { color: colors.mutedForeground }]}>GENERATED PROPOSAL</Text>
                <Text style={[styles.proposalText, { color: colors.foreground }]}>{result.proposal}</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  headerTitle: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold", letterSpacing: 1 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  formCard: { marginHorizontal: 16, marginBottom: 16 },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 6 },
  geminiLabel: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 6 },
  geminiHint: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  row: { flexDirection: "row", gap: 10, marginBottom: 14 },
  skillInputRow: { flexDirection: "row", gap: 8 },
  addBtn: { borderWidth: 1, borderRadius: 4, width: 40, alignItems: "center", justifyContent: "center" },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 3,
    borderWidth: 1,
  },
  tagText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 4,
    borderWidth: 1,
    marginTop: 4,
  },
  submitText: { fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold" },
  traceBox: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 4,
    padding: 12,
    gap: 4,
  },
  traceText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  resultCard: { marginHorizontal: 16, marginBottom: 24, borderWidth: 1, borderRadius: 4, overflow: "hidden" },
  decisionBanner: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14 },
  decisionText: { fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  decisionReason: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  metricsRow: { flexDirection: "row", borderBottomWidth: 1, paddingVertical: 14 },
  metricItem: { flex: 1, alignItems: "center", gap: 6 },
  metricDivider: { width: 1 },
  metricValue: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold" },
  metricLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  riskBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 3, borderWidth: 1 },
  riskBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  behavSection: { padding: 14, borderBottomWidth: 1 },
  behavHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  behavTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", flex: 1 },
  behavBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 3, borderWidth: 1 },
  behavBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  behavSummary: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  signalSection: { padding: 14, borderBottomWidth: 1, gap: 6 },
  sectionMini: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 6 },
  signalRow: { flexDirection: "row", gap: 6 },
  signalKey: { fontSize: 11, fontFamily: "Inter_400Regular", width: 66 },
  signalVal: { fontSize: 11, fontFamily: "Inter_500Medium", flex: 1 },
  proposalSection: { padding: 14 },
  proposalText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 20 },
});
