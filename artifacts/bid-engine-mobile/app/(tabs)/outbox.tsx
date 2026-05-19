import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListBids,
  useDeleteBid,
  getListBidsQueryKey,
  getGetBidStatsQueryKey,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

type Bid = {
  id: number;
  jobTitle: string;
  matchScore: number;
  proposal: string;
  riskClassification: string;
  agentDecision: string;
  jobDescription: string;
  requiredSkills: string;
  declaredBudget: number;
  clientHistoricSpend: number;
  behavioralRiskLevel: string;
  behavioralSummary: string;
  createdAt: string;
};

const BEHAVIORAL_COLORS = {
  LOW: "success",
  MEDIUM: "warning",
  CRITICAL: "destructive",
} as const;

function BidCard({ bid, expanded, onToggle, onDelete, colors }: {
  bid: Bid;
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
  colors: any;
}) {
  const isExecuted = bid.agentDecision === "EXECUTE_BID_PIPELINE";
  const isLowRisk = bid.riskClassification === "LOW_RISK";
  const behavLevel = bid.behavioralRiskLevel ?? "N/A";
  const behavKey = BEHAVIORAL_COLORS[behavLevel as keyof typeof BEHAVIORAL_COLORS];
  const behavColor = behavKey ? colors[behavKey] : colors.mutedForeground;
  const behavDimKey = behavKey ? `${behavKey}Dim` : null;
  const behavDim = behavDimKey ? colors[behavDimKey] : colors.secondary;

  const date = new Date(bid.createdAt);
  const dateStr = date.toLocaleDateString([], { month: "short", day: "numeric" });
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const skills = bid.requiredSkills ? bid.requiredSkills.split(", ").filter(Boolean) : [];

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Header Row — title/meta is tappable for expand; badges/delete are siblings, not nested */}
      <View style={styles.cardHeader}>
        <TouchableOpacity onPress={onToggle} style={styles.cardHeaderLeft} activeOpacity={0.7}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={1}>{bid.jobTitle}</Text>
          <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
            {dateStr} {timeStr} · ${bid.declaredBudget.toLocaleString()}
          </Text>
        </TouchableOpacity>
        <View style={styles.headerBadges}>
          <View style={[styles.badge, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            <Text style={[styles.badgeText, { color: colors.foreground }]}>{bid.matchScore.toFixed(0)}%</Text>
          </View>
          <View style={[
            styles.badge,
            { backgroundColor: isExecuted ? colors.primaryDim : colors.secondary, borderColor: isExecuted ? colors.primary : colors.border }
          ]}>
            <Feather name={isExecuted ? "check-circle" : "x-circle"} size={11} color={isExecuted ? colors.primary : colors.mutedForeground} />
          </View>
          <View style={[
            styles.badge,
            { backgroundColor: isLowRisk ? colors.successDim : colors.destructiveDim, borderColor: isLowRisk ? colors.success : colors.destructive }
          ]}>
            <Feather name={isLowRisk ? "shield" : "alert-triangle"} size={11} color={isLowRisk ? colors.success : colors.destructive} />
          </View>
          {behavLevel !== "N/A" && (
            <View style={[styles.badge, { backgroundColor: behavDim, borderColor: behavColor }]}>
              <Feather name="cpu" size={10} color={behavColor} />
            </View>
          )}
          <TouchableOpacity
            onPress={onDelete}
            style={[styles.deleteBtn, { borderColor: colors.border }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="trash-2" size={13} color={colors.destructive} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onToggle} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Feather name={expanded ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Expanded Content */}
      {expanded && (
        <View style={[styles.cardExpanded, { borderTopColor: colors.border }]}>
          {/* Gemini behavioral audit */}
          {behavLevel !== "N/A" && (
            <View style={[styles.expandSection, { borderBottomColor: colors.border }]}>
              <View style={styles.expandSectionHeader}>
                <Feather name="cpu" size={12} color={colors.primary} />
                <Text style={[styles.expandSectionLabel, { color: colors.mutedForeground }]}>GEMINI BEHAVIORAL AUDIT</Text>
                <View style={[styles.badge, { backgroundColor: behavDim, borderColor: behavColor }]}>
                  <Text style={[styles.badgeText, { color: behavColor }]}>{behavLevel}</Text>
                </View>
              </View>
              <Text style={[styles.expandText, { color: colors.mutedForeground }]}>{bid.behavioralSummary}</Text>
            </View>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <View style={[styles.expandSection, { borderBottomColor: colors.border }]}>
              <Text style={[styles.expandSectionLabel, { color: colors.mutedForeground }]}>REQUIRED SKILLS</Text>
              <View style={styles.tagsRow}>
                {skills.map((s) => (
                  <View key={s} style={[styles.tag, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
                    <Text style={[styles.tagText, { color: colors.foreground }]}>{s}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Proposal — the 3-step action chain */}
          {bid.proposal && (
            <View style={styles.expandSection}>
              <Text style={[styles.expandSectionLabel, { color: colors.mutedForeground }]}>AGENT EXECUTION CHAIN</Text>
              <View style={[styles.actionStep, { borderColor: colors.border }]}>
                <View style={[styles.stepNum, { backgroundColor: colors.primaryDim }]}>
                  <Text style={[styles.stepNumText, { color: colors.primary }]}>1</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>Outbox Transaction Committed</Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>Bid #{bid.id} written to PostgreSQL outbox_bids</Text>
                </View>
                <Feather name="check" size={14} color={colors.success} />
              </View>
              <View style={[styles.actionStep, { borderColor: colors.border }]}>
                <View style={[styles.stepNum, { backgroundColor: colors.primaryDim }]}>
                  <Text style={[styles.stepNumText, { color: colors.primary }]}>2</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>Tailored Proposal Drafted</Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>Execution_Agent_Omega · Match: {bid.matchScore.toFixed(0)}%</Text>
                </View>
                <Feather name="check" size={14} color={colors.success} />
              </View>
              <View style={[styles.actionStep, { borderColor: colors.border }]}>
                <View style={[styles.stepNum, { backgroundColor: colors.primaryDim }]}>
                  <Text style={[styles.stepNumText, { color: colors.primary }]}>3</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>Pipeline State Logged</Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>Trace event committed to audit trail</Text>
                </View>
                <Feather name="check" size={14} color={colors.success} />
              </View>
              <Text style={[styles.expandSectionLabel, { color: colors.mutedForeground, marginTop: 12 }]}>PROPOSAL TEXT</Text>
              <Text style={[styles.expandText, { color: colors.foreground }]}>{bid.proposal}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

export default function OutboxScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: bids, isLoading, refetch } = useListBids({ query: { queryKey: getListBidsQueryKey() } });
  const deleteBid = useDeleteBid();

  const handleDelete = (id: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    deleteBid.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBidsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBidStatsQueryKey() });
        if (expandedId === id) setExpandedId(null);
      }
    });
  };

  const topPad = Platform.OS === "web" ? insets.top + 67 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 20 }]}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>&gt; BID_OUTBOX</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          {bids ? `${bids.length} proposal${bids.length !== 1 ? "s" : ""} committed` : "Loading..."}
        </Text>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />
      ) : !bids || bids.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="briefcase" size={36} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Outbox is empty.</Text>
          <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>Run the Analyzer to generate proposals.</Text>
        </View>
      ) : (
        <FlatList
          data={bids}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100, paddingTop: 8 }}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          renderItem={({ item }) => (
            <BidCard
              bid={item}
              expanded={expandedId === item.id}
              onToggle={() => {
                setExpandedId(expandedId === item.id ? null : item.id);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              onDelete={() => handleDelete(item.id)}
              colors={colors}
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          scrollEnabled={!!(bids && bids.length > 0)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerTitle: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold", letterSpacing: 1 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  emptyText: { fontSize: 16, fontFamily: "Inter_500Medium" },
  emptyHint: { fontSize: 13, fontFamily: "Inter_400Regular" },
  card: { borderWidth: 1, borderRadius: 4, overflow: "hidden" },
  cardHeader: { flexDirection: "row", alignItems: "center", padding: 12, gap: 8 },
  cardHeaderLeft: { flex: 1 },
  cardTitle: { fontSize: 13, fontFamily: "Inter_500Medium" },
  cardMeta: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2 },
  headerBadges: { flexDirection: "row", alignItems: "center", gap: 5 },
  badge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 3, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  deleteBtn: { padding: 4, borderWidth: 1, borderRadius: 3 },
  cardExpanded: { borderTopWidth: 1 },
  expandSection: { padding: 12, borderBottomWidth: 1 },
  expandSectionHeader: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 6 },
  expandSectionLabel: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 6, flex: 1 },
  expandText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  tag: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 3, borderWidth: 1 },
  tagText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  actionStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: 4,
    marginBottom: 6,
  },
  stepNum: { width: 22, height: 22, borderRadius: 2, alignItems: "center", justifyContent: "center" },
  stepNumText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  stepTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  stepSub: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 1 },
});
