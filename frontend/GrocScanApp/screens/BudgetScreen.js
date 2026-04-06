// screens/BudgetScreen.js
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, shadow } from "../constants/theme";

const PRESETS = [200, 300, 500, 1000];

export default function BudgetScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [budget, setBudget] = useState("500");
  const [tripName, setTripName] = useState("");
  const [nameError, setNameError] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState(500);

  const canStart = parseFloat(budget) > 0 && tripName.trim().length > 0;

  function handlePreset(val) {
    setSelectedPreset(val);
    setBudget(String(val));
  }

  function handleStart() {
    if (!tripName.trim()) {
      setNameError(true);
      return;
    }
    navigation.navigate("Scanner", {
      budget: parseFloat(budget) || 500,
      tripName: tripName.trim(),
    });
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* ── Hero band — respects the real status bar height ── */}
      <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
        <View style={styles.brandRow}>
          <View style={styles.brandIcon}>
            <MaterialCommunityIcons name="qrcode-scan" size={22} color="#fff" />
          </View>
          <View>
            <Text style={styles.brandName}>SulitScan</Text>
            <Text style={styles.brandSub}>
              Real-time grocery budget tracker
            </Text>
          </View>
        </View>
        <Text style={styles.heroLabel}>SET YOUR BUDGET</Text>
        <View style={styles.amountRow}>
          <Text style={styles.peso}>₱</Text>
          <TextInput
            style={styles.budgetField}
            value={budget}
            onChangeText={(v) => {
              setBudget(v);
              setSelectedPreset(null);
            }}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="rgba(255,255,255,.25)"
            selectionColor="#fff"
          />
        </View>
        <View style={styles.fieldLine} />
      </View>

      <ScrollView
        style={styles.body}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
      >
        {/* Presets */}
        <Text style={styles.secLabel}>QUICK PRESETS</Text>
        <View style={styles.presetGrid}>
          {PRESETS.map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.preset, selectedPreset === p && styles.presetSel]}
              onPress={() => handlePreset(p)}
            >
              <Text
                style={[
                  styles.presetTxt,
                  selectedPreset === p && styles.presetTxtSel,
                ]}
              >
                ₱{p >= 1000 ? "1K" : p}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Trip name */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Trip name <Text style={{ color: colors.error }}>*</Text>
          </Text>
          <TextInput
            style={[styles.textInput, nameError && styles.inputErr]}
            value={tripName}
            onChangeText={(v) => {
              setTripName(v);
              setNameError(false);
            }}
            placeholder="e.g. Weekly Groceries, Palengke Run…"
            placeholderTextColor={colors.ink3}
            maxLength={40}
          />
          {nameError && (
            <Text style={styles.errMsg}>
              Please enter a trip name to continue.
            </Text>
          )}
        </View>

        {/* Info card */}
        <View style={styles.infoCard}>
          <MaterialCommunityIcons
            name="lightbulb-on"
            size={19}
            color={colors.primary}
            style={{ marginTop: 1 }}
          />
          <Text style={styles.infoTxt}>
            Use <Text style={{ fontWeight: "700" }}>Scan</Text> mode for
            barcoded items. Use{" "}
            <Text style={{ fontWeight: "700" }}>Manual</Text> for loose
            vegetables and unlabeled goods.
          </Text>
        </View>

        {/* Start button */}
        <TouchableOpacity
          style={[styles.startBtn, !canStart && styles.startBtnDisabled]}
          onPress={handleStart}
          disabled={!canStart}
        >
          <MaterialCommunityIcons name="cart" size={20} color="#fff" />
          <Text style={styles.startTxt}>Start Shopping</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },

  hero: { paddingHorizontal: 28, paddingBottom: 36 },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 26,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: { fontSize: 21, fontWeight: "700", color: "#fff" },
  brandSub: { fontSize: 10, color: "rgba(255,255,255,.7)", marginTop: 1 },
  heroLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "rgba(255,255,255,.7)",
    letterSpacing: 1,
    marginBottom: 6,
  },
  amountRow: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  peso: {
    fontSize: 26,
    fontWeight: "600",
    color: "rgba(255,255,255,.8)",
    marginBottom: 6,
  },
  budgetField: {
    flex: 1,
    fontSize: 52,
    fontWeight: "800",
    color: "#fff",
    padding: 0,
    margin: 0,
  },
  fieldLine: {
    height: 2,
    backgroundColor: "rgba(255,255,255,.3)",
    borderRadius: 2,
    marginTop: 4,
  },

  body: {
    flex: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  secLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink2,
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  presetGrid: { flexDirection: "row", gap: 8, marginBottom: 20 },
  preset: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: "#fff",
    alignItems: "center",
  },
  presetSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  presetTxt: { fontSize: 12, fontWeight: "600", color: colors.ink2 },
  presetTxtSel: { color: "#fff" },

  fieldGroup: { marginBottom: 18 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.ink2,
    marginBottom: 6,
  },
  textInput: {
    width: "100%",
    padding: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.md,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface2,
  },
  inputErr: { borderColor: colors.error },
  errMsg: { fontSize: 11, color: colors.error, marginTop: 4 },

  infoCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: 13,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    marginBottom: 20,
  },
  infoTxt: { flex: 1, fontSize: 12, color: colors.primaryDark, lineHeight: 19 },

  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    padding: 17,
    borderRadius: radius.xl,
    ...shadow.e2,
  },
  startBtnDisabled: { backgroundColor: colors.outline2 },
  startTxt: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.2,
  },
});
