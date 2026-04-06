// screens/HistoryScreen.js
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../api";
import { colors, ITEM_ICONS, radius, shadow } from "../constants/theme";

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const [trips, setTrips] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  async function loadData(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [tripsData, statsData] = await Promise.all([
        api.getTrips(),
        api.getStats(),
      ]);
      setTrips(tripsData);
      setStats(statsData);
    } catch (err) {
      console.warn("[History] Failed to load:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function toggleExpand(id) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      {/* ── Header — respects status bar height ── */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.heading}>Past Trips</Text>
        <Text style={styles.subheading}>Tap a trip to see its items</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* ── Stats strip ── */}
        {stats && stats.total_trips > 0 && (
          <View style={styles.statStrip}>
            {[
              { val: stats.total_trips, lbl: "Trips" },
              {
                val: `₱${parseFloat(stats.avg_spent).toFixed(0)}`,
                lbl: "Avg Spend",
              },
              {
                val: `₱${parseFloat(stats.total_saved).toFixed(0)}`,
                lbl: "Total Saved",
              },
            ].map((s, i) => (
              <View key={i} style={[styles.stat, i < 2 && styles.statBorder]}>
                <Text style={styles.statVal}>{s.val}</Text>
                <Text style={styles.statLbl}>{s.lbl}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Trip cards ── */}
        <View style={styles.cards}>
          {trips.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="receipt"
                size={48}
                color={colors.ink3}
                style={{ opacity: 0.25, marginBottom: 12 }}
              />
              <Text style={styles.emptyH}>No trips yet</Text>
              <Text style={styles.emptyP}>
                Complete your first shopping trip and save it to see your
                history here.
              </Text>
            </View>
          ) : (
            trips.map((trip) => {
              const pct = Math.min(
                (parseFloat(trip.spent) / parseFloat(trip.budget)) * 100,
                100,
              );
              const over = parseFloat(trip.spent) > parseFloat(trip.budget);
              const warn = !over && pct >= 80;
              const saved = parseFloat(trip.budget) - parseFloat(trip.spent);
              const count = trip.items.reduce((s, it) => s + it.qty, 0);
              const expanded = expandedId === trip.id;

              return (
                <TouchableOpacity
                  key={trip.id}
                  style={styles.tripCard}
                  onPress={() => toggleExpand(trip.id)}
                  activeOpacity={0.85}
                >
                  {/* Top row */}
                  <View style={styles.tcTop}>
                    <View style={styles.tcLeft}>
                      <Text style={styles.tcName}>{trip.name}</Text>
                      <Text style={styles.tcDate}>{trip.date}</Text>
                    </View>
                    <Text style={styles.tcAmount}>
                      ₱{parseFloat(trip.spent).toFixed(0)}
                    </Text>
                  </View>

                  {/* Tags */}
                  <View style={styles.tcMeta}>
                    <View style={[styles.tcTag, styles.tcTagItems]}>
                      <MaterialCommunityIcons
                        name="package-variant"
                        size={12}
                        color={colors.primaryDark}
                      />
                      <Text style={styles.tcTagItemsTxt}>{count} items</Text>
                    </View>
                    <View
                      style={[
                        styles.tcTag,
                        over ? styles.tcTagOver : styles.tcTagSaved,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={over ? "alert" : "piggy-bank"}
                        size={12}
                        color={over ? colors.error : colors.ok}
                      />
                      <Text
                        style={[
                          styles.tcTagTxt,
                          { color: over ? colors.error : colors.ok },
                        ]}
                      >
                        {over
                          ? `₱${Math.abs(saved).toFixed(0)} over`
                          : `₱${saved.toFixed(2)} saved`}
                      </Text>
                    </View>
                  </View>

                  {/* Mini budget bar */}
                  <View style={styles.tcBarWrap}>
                    <View style={styles.tcBarLbls}>
                      <Text style={styles.tcBarLbl}>₱0</Text>
                      <Text style={styles.tcBarLbl}>
                        Budget ₱{parseFloat(trip.budget).toLocaleString()}
                      </Text>
                    </View>
                    <View style={styles.tcBarTrack}>
                      <View
                        style={[
                          styles.tcBarFill,
                          { width: `${pct}%` },
                          over && styles.tcBarOver,
                          warn && styles.tcBarWarn,
                        ]}
                      />
                    </View>
                  </View>

                  {/* Expanded items */}
                  {expanded && (
                    <View style={styles.tripDetail}>
                      {trip.items.map((it, i) => (
                        <View
                          key={i}
                          style={[styles.tdItem, i === 0 && styles.tdItemFirst]}
                        >
                          <View style={styles.tdIco}>
                            <MaterialCommunityIcons
                              name={ITEM_ICONS[it.icon_idx] || "shopping"}
                              size={16}
                              color={colors.primary}
                            />
                          </View>
                          <Text style={styles.tdName} numberOfLines={1}>
                            {it.name}
                          </Text>
                          <Text style={styles.tdQty}>×{it.qty}</Text>
                          <Text style={styles.tdPrice}>
                            ₱{parseFloat(it.total).toFixed(2)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface2 },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: colors.surface,
  },
  heading: { fontSize: 22, fontWeight: "800", color: colors.ink },
  subheading: { fontSize: 12, color: colors.ink2, marginTop: 2 },
  scroll: { flex: 1 },

  statStrip: {
    flexDirection: "row",
    margin: 14,
    marginHorizontal: 16,
    backgroundColor: "#fff",
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadow.e1,
  },
  stat: { flex: 1, padding: 14, alignItems: "center" },
  statBorder: { borderRightWidth: 1, borderRightColor: colors.outline },
  statVal: { fontSize: 16, fontWeight: "800", color: colors.primary },
  statLbl: {
    fontSize: 9,
    fontWeight: "600",
    color: colors.ink2,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 2,
  },

  cards: { paddingHorizontal: 16 },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 16,
  },
  emptyH: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
    marginBottom: 6,
  },
  emptyP: {
    fontSize: 12,
    color: colors.ink2,
    textAlign: "center",
    lineHeight: 19,
  },

  tripCard: {
    backgroundColor: "#fff",
    borderRadius: radius.lg,
    padding: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    ...shadow.e1,
  },
  tcTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  tcLeft: {},
  tcName: { fontSize: 14, fontWeight: "700", color: colors.ink },
  tcDate: { fontSize: 11, color: colors.ink2, marginTop: 2 },
  tcAmount: { fontSize: 18, fontWeight: "800", color: colors.primary },
  tcMeta: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  tcTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  tcTagItems: { backgroundColor: colors.primaryLight },
  tcTagItemsTxt: { fontSize: 10, fontWeight: "600", color: colors.primaryDark },
  tcTagSaved: { backgroundColor: colors.okCont },
  tcTagOver: { backgroundColor: colors.errorCont },
  tcTagTxt: { fontSize: 10, fontWeight: "600" },

  tcBarWrap: { marginTop: 10 },
  tcBarLbls: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  tcBarLbl: { fontSize: 9, fontWeight: "600", color: colors.ink2 },
  tcBarTrack: {
    height: 4,
    backgroundColor: colors.surface3,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  tcBarFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  tcBarOver: { backgroundColor: colors.error },
  tcBarWarn: { backgroundColor: colors.warn },

  tripDetail: {
    marginTop: 8,
    backgroundColor: colors.surface2,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  tdItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 9,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: colors.outline,
  },
  tdItemFirst: { borderTopWidth: 0 },
  tdIco: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  tdName: { flex: 1, fontSize: 12, fontWeight: "500", color: colors.ink },
  tdQty: { fontSize: 11, color: colors.ink2, marginRight: 6 },
  tdPrice: { fontSize: 12, fontWeight: "700", color: colors.ink },
});
