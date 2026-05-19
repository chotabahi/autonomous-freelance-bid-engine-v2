import { useGetBidStats, useListBids, getGetBidStatsQueryKey, getListBidsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const AGENT_STATUS = [
  { name: "Intake_Agent_Alpha", short: "INTAKE" },
  { name: "Audit_Agent_Alpha", short: "AUDIT·GEMINI", gemini: true },
  { name: "Matching_Agent_Beta", short: "MATCHING" },
  { name: "Execution_Agent_Omega", short: "EXECUTION" },
];

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.statValue, { color: accent ?? colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

function BidRow({ bid, colors }: { bid: any; colors: any }) {
  const isExecuted = bid.agentDecision === "EXECUTE_BID_PIPELINE";
  const isLowRisk = bid.riskClassification === "LOW_RISK";
  const behavLevel = bid.behavioralRiskLevel ?? "N/A";
  const behavColor =
    behavLevel === "LOW" ? colors.success :
    behavLevel === "MEDIUM" ? colors.warning :
    behavLevel === "CRITICAL" ? colors.destructive :
    colors.mutedForeground;

  const date = new Date(bid.createdAt);
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <View style={[styles.bidRow, { borderBottomColor: colors.border }]}>
      <View style={{ flex: 1, marginRight: 8 }}>
        <Text style={[styles.bidTitle, { color: colors.foreground }]} numberOfLines={1}>{bid.jobTitle}</Text>
        <Text style={[styles.bidMeta, { color: colors.mutedForeground }]}>{timeStr} · ${bid.declaredBudget.toLocaleString()}</Text>
      </View>
      <View style={styles.bidBadges}>
        <View style={[styles.badge, { backgroundColor: isExecuted ? colors.primaryDim : colors.secondary, borderColor: isExecuted ? colors.primary : colors.border }]}>
          <Text style={[styles.badgeText, { color: isExecuted ? colors.primary : colors.mutedForeground }]}>
            {bid.matchScore.toFixed(0)}%
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: isLowRisk ? colors.successDim : colors.destructiveDim, borderColor: isLowRisk ? colors.success : colors.destructive }]}>
          <Feather name={isLowRisk ? "shield" : "alert-triangle"} size={10} color={isLowRisk ? colors.success : colors.destructive} />
        </View>
        {behavLevel !== "N/A" && (
          <View style={[styles.badge, { backgroundColor: colors.indigoDim, borderColor: colors.indigo }]}>
            <Feather name="cpu" size={9} color={behavColor} />
          </View>
        )}
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useGetBidStats({
    query: { queryKey: getGetBidStatsQueryKey() }
  });
  const { data: bids, isLoading: bidsLoading, refetch: refetchBids } = useListBids({
    query: { queryKey: getListBidsQueryKey() }
  });

  const recentBids = bids?.slice(0, 5) ?? [];

  const onRefresh = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Promise.all([refetchStats(), refetchBids()]);
  };

  const topPadding = Platform.OS === "web" ? insets.top + 67 : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 34, paddingTop: topPadding }}
      refreshControl={
        <RefreshControl
          refreshing={statsLoading || bidsLoading}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.primary }]}>FBE_CTRL</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>Operations Overview</Text>
        </View>
        <View style={[styles.onlineDot, { backgroundColor: colors.success }]} />
      </View>

      {/* Stats Grid */}
      {statsLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
      ) : stats ? (
        <View style={styles.statsGrid}>
          <StatCard label="ANALYSED" value={stats.total} />
          <StatCard label="EXECUTED" value={stats.executed} accent={colors.primary} />
          <StatCard label="REJECTED" value={stats.rejected} accent={colors.mutedForeground} />
          <StatCard label="AVG MATCH" value={`${stats.averageMatchScore.toFixed(0)}%`} />
          <StatCard label="LOW RISK" value={stats.lowRisk} accent={colors.success} />
          <StatCard label="CRITICAL" value={stats.criticalContradiction} accent={colors.destructive} />
        </View>
      ) : null}

      {/* Agent Status */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Agent Pipeline</Text>
        {AGENT_STATUS.map((agent) => (
          <View key={agent.name} style={[styles.agentRow, { borderTopColor: colors.border }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {agent.gemini && <Feather name="cpu" size={12} color={colors.primary} />}
              <Text style={[styles.agentName, { color: colors.mutedForeground }]}>{agent.name}</Text>
            </View>
            <View style={[styles.onlineBadge, { backgroundColor: colors.successDim, borderColor: colors.success }]}>
              <View style={[styles.dot, { backgroundColor: colors.success }]} />
              <Text style={[styles.onlineBadgeText, { color: colors.success }]}>ONLINE</Text>
            </View>
          </View>
        ))}
        <View style={[styles.readinessBar, { borderTopColor: colors.border }]}>
          <View style={styles.readinessRow}>
            <Text style={[styles.readinessLabel, { color: colors.mutedForeground }]}>Pipeline Readiness</Text>
            <Text style={[styles.readinessValue, { color: colors.primary }]}>100%</Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.secondary }]}>
            <View style={[styles.progressFill, { backgroundColor: colors.primary, width: "100%" }]} />
          </View>
        </View>
      </View>

      {/* Recent Intelligence */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Intelligence</Text>
        {bidsLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
        ) : recentBids.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="inbox" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No bids yet. Run the Analyzer.</Text>
          </View>
        ) : (
          recentBids.map((bid) => <BidRow key={bid.id} bid={bid} colors={colors} />)
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold", letterSpacing: 1 },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 16,
  },
  statCard: {
    width: "30.5%",
    borderWidth: 1,
    borderRadius: 4,
    padding: 12,
  },
  statValue: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 9, fontFamily: "Inter_500Medium", marginTop: 4, letterSpacing: 0.5, textTransform: "uppercase" },
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: 4,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    padding: 14,
    paddingBottom: 10,
  },
  agentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  agentName: { fontSize: 11, fontFamily: "Inter_400Regular" },
  onlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    borderWidth: 1,
  },
  dot: { width: 5, height: 5, borderRadius: 3 },
  onlineBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  readinessBar: { padding: 14, borderTopWidth: 1 },
  readinessRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  readinessLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  readinessValue: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  progressTrack: { height: 3, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  bidRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  bidTitle: { fontSize: 13, fontFamily: "Inter_500Medium" },
  bidMeta: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2 },
  bidBadges: { flexDirection: "row", gap: 4, alignItems: "center" },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", paddingVertical: 24, gap: 8 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
