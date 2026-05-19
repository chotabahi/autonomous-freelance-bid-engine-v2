import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useListLogs, getListLogsQueryKey } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { Feather } from "@expo/vector-icons";

type TraceLog = {
  id: number;
  agentComponent: string;
  operationExecuted: string;
  systemMessage: string;
  statusCode: string;
  createdAt: string;
};

const AGENT_COLORS: Record<string, string> = {
  Intake_Agent_Alpha: "primary",
  Audit_Agent_Alpha: "indigo",
  Matching_Agent_Beta: "warning",
  Execution_Agent_Omega: "success",
};

const STATUS_CONFIG: Record<string, { icon: string; colorKey: string }> = {
  SUCCESS: { icon: "check-circle", colorKey: "success" },
  HALT: { icon: "x-circle", colorKey: "destructive" },
  RUNNING: { icon: "loader", colorKey: "primary" },
  WARN: { icon: "alert-circle", colorKey: "warning" },
};

function LogEntry({ log, colors }: { log: TraceLog; colors: any }) {
  const agentColorKey = AGENT_COLORS[log.agentComponent] ?? "mutedForeground";
  const agentColor = colors[agentColorKey] ?? colors.mutedForeground;
  const statusCfg = STATUS_CONFIG[log.statusCode] ?? STATUS_CONFIG["RUNNING"];
  const statusColor = colors[statusCfg.colorKey] ?? colors.primary;
  const statusDimKey = `${statusCfg.colorKey}Dim`;
  const statusDim = colors[statusDimKey] ?? colors.secondary;

  const date = new Date(log.createdAt);
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <View style={[styles.logEntry, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.logLeft}>
        <Text style={[styles.logTime, { color: colors.mutedForeground }]}>{timeStr}</Text>
        <Text style={[styles.logAgent, { color: agentColor }]}>{log.agentComponent}</Text>
        <Text style={[styles.logOp, { color: colors.mutedForeground }]}>{log.operationExecuted}</Text>
        <Text style={[styles.logMessage, { color: colors.foreground }]} numberOfLines={2}>{log.systemMessage}</Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: statusDim, borderColor: statusColor }]}>
        <Feather name={statusCfg.icon as any} size={11} color={statusColor} />
        <Text style={[styles.statusText, { color: statusColor }]}>{log.statusCode}</Text>
      </View>
    </View>
  );
}

export default function LogsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const { data: logs, isLoading, refetch } = useListLogs({ query: { queryKey: getListLogsQueryKey() } });

  const topPad = Platform.OS === "web" ? insets.top + 67 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 20 }]}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>&gt; AUDIT_TRAIL</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          {logs ? `${logs.length} trace event${logs.length !== 1 ? "s" : ""} recorded` : "Loading..."}
        </Text>
      </View>

      {/* Legend */}
      <View style={[styles.legend, { borderBottomColor: colors.border }]}>
        {Object.entries(AGENT_COLORS).map(([agent, colorKey]) => (
          <View key={agent} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors[colorKey as keyof typeof colors] as string }]} />
            <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
              {agent.replace(/_/g, " ").split(" ").slice(0, 2).join(" ")}
            </Text>
          </View>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />
      ) : !logs || logs.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="activity" size={36} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No trace events yet.</Text>
          <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>Run the Analyzer to generate logs.</Text>
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100, paddingTop: 8 }}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />
          }
          renderItem={({ item }) => <LogEntry log={item} colors={colors} />}
          ItemSeparatorComponent={() => <View style={{ height: 4 }} />}
          scrollEnabled={!!(logs && logs.length > 0)}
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
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    marginBottom: 4,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 10, fontFamily: "Inter_400Regular" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  emptyText: { fontSize: 16, fontFamily: "Inter_500Medium" },
  emptyHint: { fontSize: 13, fontFamily: "Inter_400Regular" },
  logEntry: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    padding: 10,
    borderWidth: 1,
    borderRadius: 4,
  },
  logLeft: { flex: 1, gap: 2 },
  logTime: { fontSize: 10, fontFamily: "Inter_400Regular" },
  logAgent: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  logOp: { fontSize: 10, fontFamily: "Inter_400Regular" },
  logMessage: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 2 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  statusText: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
});
