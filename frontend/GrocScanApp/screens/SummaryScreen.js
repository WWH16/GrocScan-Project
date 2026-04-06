// screens/SummaryScreen.js
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../api";
import { colors, ITEM_ICONS, radius, shadow } from "../constants/theme";

export default function SummaryScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { budget, tripName, items, totalSpent } = route.params;
  const saved = budget - totalSpent;
  const isOver = saved < 0;
  const pct = Math.min((totalSpent / budget) * 100, 100);
  const count = items.reduce((s, it) => s + it.qty, 0);

  const [modalVisible, setModalVisible] = useState(false);
  const [saveName, setSaveName] = useState(tripName);
  const [saving, setSaving] = useState(false);

  function statusPill() {
    if (pct >= 100)
      return { label: "Over Budget", cls: "over", icon: "alert-circle" };
    if (pct >= 80)
      return { label: "Near Limit", cls: "warning", icon: "information" };
    return { label: "Within Budget", cls: "safe", icon: "check-circle" };
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        name: saveName.trim() || tripName,
        budget: parseFloat(budget.toFixed(2)),
        spent: parseFloat(totalSpent.toFixed(2)),
        items: items.map((it) => ({
          name: it.name,
          price: parseFloat(it.price.toFixed(2)),
          qty: it.qty,
          icon_idx: it.iconIdx,
        })),
      };
      await api.saveTrip(payload);
      setModalVisible(false);
      navigation.reset({ index: 0, routes: [{ name: "HomeTabs" }] });
    } catch (err) {
      Alert.alert(
        "Save failed",
        "Could not save the trip. Is the Django server running?",
      );
    } finally {
      setSaving(false);
    }
  }

  const sp = statusPill();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* ── AppBar ── */}
      <View style={[styles.appbar, { paddingTop: insets.top + 8 }]}>
        <View style={styles.appbarRow}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.goBack()}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.appbarTitle}>Trip Summary</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {/* ── Result card ── */}
        <View style={styles.resultCard}>
          <Text style={styles.rcLabel}>TOTAL SPENT</Text>
          <View style={styles.rcTrip}>
            <MaterialCommunityIcons
              name="store"
              size={15}
              color={colors.primary}
            />
            <Text style={styles.rcTripName}>{tripName}</Text>
          </View>
          <Text style={styles.rcAmount}>
            <Text style={styles.rcCurrency}>₱</Text>
            {totalSpent.toFixed(2)}
          </Text>

          {/* Pills */}
          <View style={styles.pills}>
            <View style={[styles.pill, styles.pillItems]}>
              <MaterialCommunityIcons
                name="package-variant"
                size={14}
                color={colors.primaryDark}
              />
              <Text style={styles.pillTxtItems}>
                {count} item{count !== 1 ? "s" : ""}
              </Text>
            </View>
            <View
              style={[styles.pill, isOver ? styles.pillOver : styles.pillSaved]}
            >
              <MaterialCommunityIcons
                name={isOver ? "alert" : "piggy-bank"}
                size={14}
                color={isOver ? colors.error : colors.ok}
              />
              <Text
                style={[
                  styles.pillTxt,
                  { color: isOver ? colors.error : colors.ok },
                ]}
              >
                {isOver
                  ? `₱${Math.abs(saved).toFixed(2)} over`
                  : `₱${saved.toFixed(2)} saved`}
              </Text>
            </View>
            <View
              style={[
                styles.pill,
                sp.cls === "over"
                  ? styles.pillOver
                  : sp.cls === "warning"
                    ? styles.pillWarn
                    : styles.pillSaved,
              ]}
            >
              <MaterialCommunityIcons
                name={sp.icon}
                size={14}
                color={
                  sp.cls === "over"
                    ? colors.error
                    : sp.cls === "warning"
                      ? colors.warn
                      : colors.ok
                }
              />
              <Text
                style={[
                  styles.pillTxt,
                  {
                    color:
                      sp.cls === "over"
                        ? colors.error
                        : sp.cls === "warning"
                          ? colors.warn
                          : colors.ok,
                  },
                ]}
              >
                {sp.label}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Items list ── */}
        <View style={styles.sumSec}>
          <Text style={styles.secLabel}>ITEMS PURCHASED</Text>
          {items.map((it, i) => (
            <View key={i} style={styles.sumItem}>
              <View style={styles.siIco}>
                <MaterialCommunityIcons
                  name={ITEM_ICONS[it.iconIdx] || "shopping"}
                  size={17}
                  color={colors.primary}
                />
              </View>
              <View style={styles.siInf}>
                <Text style={styles.siName} numberOfLines={1}>
                  {it.name}
                </Text>
                <Text style={styles.siQty}>Qty: {it.qty}</Text>
              </View>
              <Text style={styles.siPrice}>
                ₱{(it.price * it.qty).toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Save button ── */}
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => setModalVisible(true)}
        >
          <MaterialCommunityIcons name="content-save" size={20} color="#fff" />
          <Text style={styles.doneTxt}>Save Trip & Finish</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Save modal ── */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalSheet, { paddingBottom: insets.bottom + 24 }]}
          >
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Save this trip?</Text>
            <Text style={styles.modalSub}>
              Give this trip a name so you can find it in your history later.
            </Text>
            <TextInput
              style={styles.modalInput}
              value={saveName}
              onChangeText={setSaveName}
              placeholder="e.g. Weekly Groceries…"
              placeholderTextColor={colors.ink3}
              maxLength={40}
            />
            <View style={styles.modalRow}>
              <TouchableOpacity
                style={styles.secBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.secBtnTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name="content-save"
                      size={17}
                      color="#fff"
                    />
                    <Text style={styles.saveBtnTxt}>Save Trip</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface2 },
  appbar: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  appbarRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  appbarTitle: { fontSize: 18, fontWeight: "700", color: "#fff" },
  scroll: { flex: 1 },

  resultCard: {
    margin: 14,
    marginHorizontal: 16,
    backgroundColor: "#fff",
    borderRadius: radius.xxl,
    padding: 22,
    ...shadow.e2,
  },
  rcLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink2,
    letterSpacing: 1,
  },
  rcTrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
    marginBottom: 2,
  },
  rcTripName: { fontSize: 13, fontWeight: "600", color: colors.primary },
  rcAmount: {
    fontSize: 40,
    fontWeight: "800",
    color: colors.ink,
    lineHeight: 48,
    marginBottom: 14,
  },
  rcCurrency: { fontSize: 19, fontWeight: "600", color: colors.ink2 },
  pills: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: radius.full,
  },
  pillItems: { backgroundColor: colors.primaryLight },
  pillTxtItems: { fontSize: 11, fontWeight: "600", color: colors.primaryDark },
  pillSaved: { backgroundColor: colors.okCont },
  pillOver: { backgroundColor: colors.errorCont },
  pillWarn: { backgroundColor: colors.warnCont },
  pillTxt: { fontSize: 11, fontWeight: "600" },

  sumSec: { marginHorizontal: 16, marginBottom: 12 },
  secLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink2,
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  sumItem: {
    backgroundColor: "#fff",
    borderRadius: radius.lg,
    padding: 10,
    paddingHorizontal: 12,
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...shadow.e1,
  },
  siIco: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  siInf: { flex: 1, minWidth: 0 },
  siName: { fontSize: 12, fontWeight: "600", color: colors.ink },
  siQty: { fontSize: 10, color: colors.ink2 },
  siPrice: { fontSize: 13, fontWeight: "700", color: colors.ink },

  doneBtn: {
    marginHorizontal: 16,
    marginTop: 4,
    padding: 14,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...shadow.e2,
  },
  doneTxt: { fontSize: 14, fontWeight: "700", color: "#fff" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: 24,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: colors.outline,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 12,
    color: colors.ink2,
    marginBottom: 20,
    lineHeight: 18,
  },
  modalInput: {
    width: "100%",
    padding: 13,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.md,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface2,
    marginBottom: 14,
  },
  modalRow: { flexDirection: "row", gap: 10 },
  secBtn: {
    flex: 1,
    padding: 13,
    backgroundColor: colors.surface3,
    borderRadius: radius.lg,
    alignItems: "center",
  },
  secBtnTxt: { fontSize: 13, fontWeight: "600", color: colors.ink2 },
  saveBtn: {
    flex: 2,
    padding: 13,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  saveBtnTxt: { fontSize: 13, fontWeight: "700", color: "#fff" },
});
