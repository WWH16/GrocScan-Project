// screens/ScannerScreen.js
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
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

export default function ScannerScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();

  // ── Trip state (editable) ─────────────────────────────────
  const [budget, setBudget] = useState(route.params.budget);
  const [tripName, setTripName] = useState(route.params.tripName);

  // ── Cart state ────────────────────────────────────────────
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState("scan"); // 'scan' | 'manual'

  // ── Camera ────────────────────────────────────────────────
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(true); // pause after each scan
  const lastBarcode = useRef(null);

  // ── Barcode lookup loading state ──────────────────────────
  const [lookingUp, setLookingUp] = useState(false);

  // ── Price modal (shown after barcode lookup) ──────────────
  const [priceModal, setPriceModal] = useState({
    visible: false,
    name: "",
    brand: "",
    barcode: "",
    price: "",
  });

  // ── Manual entry ──────────────────────────────────────────
  const [manualName, setManualName] = useState("");
  const [manualPrice, setManualPrice] = useState("");

  // ── Edit trip modal ───────────────────────────────────────
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState(tripName);
  const [editBudget, setEditBudget] = useState(String(budget));

  // ── Snackbar ──────────────────────────────────────────────
  const [snack, setSnack] = useState({ show: false, msg: "", type: "" });
  const snackTimer = useRef(null);

  // ── Computed ──────────────────────────────────────────────
  const totalSpent = items.reduce((s, it) => s + it.price * it.qty, 0);
  const pct = Math.min((totalSpent / budget) * 100, 100);
  const remaining = budget - totalSpent;
  const cartCount = items.reduce((s, it) => s + it.qty, 0);
  const isOver = totalSpent > budget;
  const isWarn = !isOver && pct >= 80;

  // ── Snackbar helper ───────────────────────────────────────
  function showSnack(msg, type = "") {
    clearTimeout(snackTimer.current);
    setSnack({ show: true, msg, type });
    snackTimer.current = setTimeout(
      () => setSnack((s) => ({ ...s, show: false })),
      2600,
    );
  }

  // ── Add item to cart ──────────────────────────────────────
  function addItem(item) {
    setItems((prev) => {
      const ex = prev.find((i) => i.name === item.name);
      if (ex)
        return prev.map((i) =>
          i.name === item.name ? { ...i, qty: i.qty + 1 } : i,
        );
      return [
        ...prev,
        {
          ...item,
          qty: 1,
          iconIdx: Math.floor(Math.random() * ITEM_ICONS.length),
        },
      ];
    });
  }

  // ── Quantity control ──────────────────────────────────────
  function changeQty(name, delta) {
    setItems((prev) =>
      prev
        .map((i) => (i.name === name ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0),
    );
  }

  // ── Real barcode scan handler ─────────────────────────────
  async function handleBarcodeScan({ data: barcode }) {
    // 1. STRICT LOCK: If we are already looking up, or if a modal is open, STOP.
    if (lookingUp || priceModal.visible || editModal || !scanning) return;

    // 2. Debounce — ignore repeated scans of the same barcode
    if (barcode === lastBarcode.current) return;

    lastBarcode.current = barcode;
    setScanning(false); // Pause scanning immediately
    setLookingUp(true);

    try {
      const result = await api.lookupBarcode(barcode);

      if (result.found) {
        const p = result.product;
        setPriceModal({
          visible: true,
          name: p.name,
          brand: p.brand || "",
          barcode: p.barcode,
          price: "",
        });
      } else {
        showSnack("Product not found — enter details manually.", "warn");
        setMode("manual");
        setManualName("");
        // Reset scanning here since no modal was opened
        setScanning(true);
        lastBarcode.current = null;
      }
    } catch {
      showSnack("Lookup failed. Check your connection.", "err");
      setScanning(true);
      lastBarcode.current = null;
    } finally {
      setLookingUp(false);
    }
  }

  // ── Confirm price and add to cart ─────────────────────────
  function handleConfirmPrice() {
    const price = parseFloat(priceModal.price);
    if (!price || price <= 0) {
      showSnack("Please enter a valid price.", "err");
      return;
    }

    addItem({ name: priceModal.name, price, barcode: priceModal.barcode });
    setPriceModal((p) => ({ ...p, visible: false, price: "" }));
    showSnack(`Added: ${priceModal.name}`, "");

    // --- ADD THESE LINES ---
    setScanning(true); // Re-enable scanner
    lastBarcode.current = null; // Clear debounce lock
    // -----------------------

    const newTotal = totalSpent + price;
    const newPct = (newTotal / budget) * 100;
    if (newPct >= 100)
      showSnack(`Over budget by ₱${(newTotal - budget).toFixed(0)}!`, "err");
    else if (newPct >= 80) showSnack("Approaching your budget limit!", "warn");
  }

  // ── Manual add ────────────────────────────────────────────
  function handleManualAdd() {
    const name = manualName.trim();
    const price = parseFloat(manualPrice);
    if (!name || !price || price <= 0) {
      showSnack("Enter a valid item name and price.", "err");
      return;
    }
    addItem({ name, price, barcode: "" });
    setManualName("");
    setManualPrice("");
    showSnack(`Added: ${name}`, "");
  }

  // ── Back with confirm ─────────────────────────────────────
  function handleBack() {
    if (items.length === 0) {
      navigation.goBack();
      return;
    }
    Alert.alert(
      "Discard this trip?",
      "Going back will lose all scanned items. This trip will not be saved.",
      [
        { text: "Keep Shopping", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => navigation.goBack(),
        },
      ],
    );
  }

  // ── Apply trip edits ──────────────────────────────────────
  function handleApplyEdit() {
    const newName = editName.trim();
    const newBudget = parseFloat(editBudget);
    if (!newName || !newBudget || newBudget <= 0) {
      showSnack("Enter a valid name and budget.", "err");
      return;
    }
    setTripName(newName);
    setBudget(newBudget);
    setEditModal(false);
    showSnack("Trip updated.", "");
  }

  // ── Checkout ──────────────────────────────────────────────
  function handleCheckout() {
    if (!items.length) return;
    navigation.navigate("Summary", { budget, tripName, items, totalSpent });
  }

  // ── Camera permission not granted yet ─────────────────────
  if (!permission) {
    return (
      <View style={styles.permWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permWrap}>
        <MaterialCommunityIcons
          name="camera-off"
          size={48}
          color={colors.ink3}
        />
        <Text style={styles.permTitle}>Camera access needed</Text>
        <Text style={styles.permSub}>
          SulitScan needs your camera to scan product barcodes.
        </Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnTxt}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Cart item row ─────────────────────────────────────────
  function renderItem({ item }) {
    return (
      <View style={styles.cartItem}>
        <View style={styles.itemIco}>
          <MaterialCommunityIcons
            name={ITEM_ICONS[item.iconIdx] || "shopping"}
            size={20}
            color={colors.primary}
          />
        </View>
        <View style={styles.itemInf}>
          <Text style={styles.itemName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.itemUnit}>₱{item.price.toFixed(2)} each</Text>
        </View>
        <View style={styles.itemRight}>
          <Text style={styles.itemTotal}>
            ₱{(item.price * item.qty).toFixed(2)}
          </Text>
          <View style={styles.qtyCtrl}>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => changeQty(item.name, -1)}
            >
              <Text style={styles.qtyBtnTxt}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qtyVal}>{item.qty}</Text>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => changeQty(item.name, 1)}
            >
              <Text style={styles.qtyBtnTxt}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* ── AppBar ── */}
      <View style={[styles.appbar, { paddingTop: insets.top + 8 }]}>
        <View style={styles.appbarRow}>
          <TouchableOpacity style={styles.iconBtn} onPress={handleBack}>
            <MaterialCommunityIcons name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.appbarTitle} numberOfLines={1}>
            {tripName}
          </Text>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              setEditName(tripName);
              setEditBudget(String(budget));
              setEditModal(true);
            }}
          >
            <MaterialCommunityIcons
              name="pencil"
              size={18}
              color="rgba(255,255,255,.8)"
            />
          </TouchableOpacity>
          <View style={styles.chipPill}>
            <Text style={styles.chipTxt}>₱{budget.toLocaleString()}</Text>
          </View>
        </View>
        <View style={styles.bpRow}>
          <View style={styles.bpLeft}>
            <Text style={styles.bpCurrency}>₱</Text>
            <Text style={styles.bpSpent}>{totalSpent.toFixed(0)}</Text>
          </View>
          <Text style={styles.bpRight}>
            {remaining >= 0
              ? `₱${remaining.toFixed(0)} remaining`
              : `₱${Math.abs(remaining).toFixed(0)} over budget`}
          </Text>
        </View>
        <View style={styles.progTrack}>
          <View
            style={[
              styles.progFill,
              { width: `${pct}%` },
              isOver && styles.progOver,
              isWarn && !isOver && styles.progWarn,
            ]}
          />
        </View>
      </View>

      {/* ── Mode tabs ── */}
      <View style={styles.modeTabs}>
        {[
          { key: "scan", icon: "barcode-scan", label: "Scan" },
          { key: "manual", icon: "pencil", label: "Manual" },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.modeTab, mode === tab.key && styles.modeTabActive]}
            onPress={() => setMode(tab.key)}
          >
            <MaterialCommunityIcons
              name={tab.icon}
              size={15}
              color={mode === tab.key ? "#fff" : colors.ink2}
            />
            <Text
              style={[
                styles.modeTabTxt,
                mode === tab.key && styles.modeTabTxtActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Manual entry panel ── */}
      {mode === "manual" && (
        <View style={styles.manualPanel}>
          <TextInput
            style={[styles.mIn, { flex: 1 }]}
            value={manualName}
            onChangeText={setManualName}
            placeholder="Item name"
            placeholderTextColor={colors.ink3}
          />
          <TextInput
            style={[styles.mIn, { width: 86 }]}
            value={manualPrice}
            onChangeText={setManualPrice}
            placeholder="₱0"
            placeholderTextColor={colors.ink3}
            keyboardType="numeric"
          />
          <TouchableOpacity style={styles.mAddBtn} onPress={handleManualAdd}>
            <MaterialCommunityIcons name="plus" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* ── Camera viewfinder ── */}
      {mode === "scan" && (
        <View style={styles.vfWrap}>
          {/* 1. The Camera (Self-closing) */}
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: [
                "ean13",
                "ean8",
                "upc_a",
                "upc_e",
                "code128",
                "code39",
              ],
            }}
            onBarcodeScanned={scanning ? handleBarcodeScan : undefined}
          />

          {/* 2. The UI Layers (Absolute positioned on top) */}
          <View style={StyleSheet.absoluteFillObject}>
            {/* Corner markers */}
            {["tl", "tr", "bl", "br"].map((pos) => (
              <View key={pos} style={[styles.vc, styles[`vc_${pos}`]]} />
            ))}

            {/* Lookup overlay */}
            {lookingUp && (
              <View style={styles.lookupOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.lookupTxt}>Looking up product…</Text>
                <TouchableOpacity
                  style={styles.rescanBtnSmall}
                  onPress={() => {
                    setLookingUp(false);
                    setScanning(true);
                    lastBarcode.current = null;
                  }}
                >
                  <Text style={styles.rescanBtnTxt}>Cancel & Rescan</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Over budget warning */}
            {isOver && !lookingUp && (
              <View style={styles.overOverlay}>
                <MaterialCommunityIcons name="alert" size={28} color="#fff" />
                <Text style={styles.overTxt}>Over budget</Text>
              </View>
            )}

            <Text
              style={[
                styles.vfHint,
                { position: "absolute", bottom: 10, alignSelf: "center" },
              ]}
            >
              {lookingUp ? "" : "Point camera at a barcode"}
            </Text>
          </View>
        </View>
      )}

      {/* ── Cart header ── */}
      <View style={styles.cartHdr}>
        <Text style={styles.cartTitle}>Cart</Text>
        <View style={styles.cartBadge}>
          <Text style={styles.cartBadgeTxt}>{cartCount}</Text>
        </View>
      </View>

      {/* ── Cart list ── */}
      <FlatList
        data={items}
        keyExtractor={(it) => it.name}
        renderItem={renderItem}
        style={styles.cartList}
        contentContainerStyle={{ padding: 16, paddingTop: 0 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="barcode-scan"
              size={34}
              color={colors.ink3}
            />
            <Text style={styles.emptyTxt}>Scan a barcode to add an item</Text>
          </View>
        }
      />

      {/* ── Bottom bar ── */}
      <View style={[styles.botBar, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLbl}>TOTAL</Text>
          <Text style={styles.totalVal}>₱{totalSpent.toFixed(2)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.priBtn, !items.length && styles.priBtnDisabled]}
          onPress={handleCheckout}
          disabled={!items.length}
        >
          <MaterialCommunityIcons name="receipt" size={18} color="#fff" />
          <Text style={styles.priBtnTxt}>View Summary</Text>
        </TouchableOpacity>
      </View>

      {/* ── Price input modal (after successful barcode scan) ── */}
      <Modal visible={priceModal.visible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalSheet, { paddingBottom: insets.bottom + 24 }]}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalProductRow}>
              <View style={styles.modalProductIcon}>
                <MaterialCommunityIcons
                  name="barcode-scan"
                  size={22}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalProductName} numberOfLines={2}>
                  {priceModal.name}
                </Text>
                {priceModal.brand ? (
                  <Text style={styles.modalProductBrand}>
                    {priceModal.brand}
                  </Text>
                ) : null}
              </View>
            </View>
            <Text style={styles.modalLabel}>Enter the shelf price (₱)</Text>
            <TextInput
              style={styles.modalInput}
              value={priceModal.price}
              onChangeText={(v) => setPriceModal((p) => ({ ...p, price: v }))}
              keyboardType="numeric"
              placeholder="e.g. 14.00"
              placeholderTextColor={colors.ink3}
              autoFocus
            />
            <View style={styles.modalRow}>
              <TouchableOpacity
                style={styles.secBtn}
                onPress={() => {
                  setPriceModal((p) => ({ ...p, visible: false }));
                  setScanning(true); // Re-enable scanner
                  lastBarcode.current = null; // Clear debounce lock
                }}
              >
                <Text style={styles.secBtnTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleConfirmPrice}
              >
                <MaterialCommunityIcons
                  name="cart-plus"
                  size={17}
                  color="#fff"
                />
                <Text style={styles.saveBtnTxt}>Add to Cart</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Edit trip modal ── */}
      <Modal visible={editModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalSheet, { paddingBottom: insets.bottom + 24 }]}
          >
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Edit Trip</Text>
            <Text style={styles.modalSubLabel}>Trip name</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Trip name"
              placeholderTextColor={colors.ink3}
              maxLength={40}
            />
            <Text style={styles.modalSubLabel}>Budget (₱)</Text>
            <TextInput
              style={styles.modalInput}
              value={editBudget}
              onChangeText={setEditBudget}
              keyboardType="numeric"
              placeholder="500"
              placeholderTextColor={colors.ink3}
            />
            <View style={styles.modalRow}>
              <TouchableOpacity
                style={styles.secBtn}
                onPress={() => setEditModal(false)}
              >
                <Text style={styles.secBtnTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleApplyEdit}
              >
                <MaterialCommunityIcons name="check" size={17} color="#fff" />
                <Text style={styles.saveBtnTxt}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Snackbar ── */}
      {snack.show && (
        <View style={styles.snack}>
          <MaterialCommunityIcons
            name={
              snack.type === "err"
                ? "alert-circle"
                : snack.type === "warn"
                  ? "alert"
                  : "check-circle"
            }
            size={18}
            color={
              snack.type === "err"
                ? "#EF9A9A"
                : snack.type === "warn"
                  ? "#FFD54F"
                  : "#80CBC4"
            }
          />
          <Text style={styles.snackTxt}>{snack.msg}</Text>
        </View>
      )}
    </View>
  );
}

const VC_SIZE = 20;
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },

  permWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
    backgroundColor: colors.surface,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },
  permSub: {
    fontSize: 13,
    color: colors.ink2,
    textAlign: "center",
    lineHeight: 20,
  },
  permBtn: {
    marginTop: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: radius.xl,
  },
  permBtnTxt: { fontSize: 14, fontWeight: "700", color: "#fff" },

  appbar: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  appbarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  appbarTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: "#fff" },
  chipPill: {
    backgroundColor: "rgba(255,255,255,.2)",
    borderRadius: radius.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  chipTxt: { fontSize: 12, fontWeight: "600", color: "#fff" },

  bpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 8,
  },
  bpLeft: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  bpCurrency: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255,255,255,.8)",
  },
  bpSpent: { fontSize: 26, fontWeight: "700", color: "#fff", lineHeight: 28 },
  bpRight: { fontSize: 12, fontWeight: "500", color: "rgba(255,255,255,.75)" },
  progTrack: {
    height: 6,
    backgroundColor: "rgba(255,255,255,.25)",
    borderRadius: radius.full,
    overflow: "hidden",
  },
  progFill: {
    height: "100%",
    backgroundColor: "#fff",
    borderRadius: radius.full,
  },
  progWarn: { backgroundColor: "#FFD54F" },
  progOver: { backgroundColor: "#EF9A9A" },

  modeTabs: {
    flexDirection: "row",
    padding: 10,
    paddingHorizontal: 16,
    gap: 8,
  },
  modeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.surface3,
  },
  modeTabActive: { backgroundColor: colors.primary, ...shadow.e1 },
  modeTabTxt: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink2,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  modeTabTxtActive: { color: "#fff" },

  manualPanel: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: radius.lg,
    flexDirection: "row",
    gap: 8,
    ...shadow.e1,
  },
  mIn: {
    padding: 10,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.sm,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.surface2,
  },
  mAddBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  vfWrap: { marginHorizontal: 16, borderRadius: radius.xl, overflow: "hidden" },
  camera: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#0d1b2a",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  vc: { position: "absolute", width: VC_SIZE, height: VC_SIZE },
  vc_tl: {
    top: 12,
    left: 12,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: colors.primary,
    borderTopLeftRadius: 4,
  },
  vc_tr: {
    top: 12,
    right: 12,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: colors.primary,
    borderTopRightRadius: 4,
  },
  vc_bl: {
    bottom: 24,
    left: 12,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: colors.primary,
    borderBottomLeftRadius: 4,
  },
  vc_br: {
    bottom: 24,
    right: 12,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: colors.primary,
    borderBottomRightRadius: 4,
  },

  lookupOverlay: {
    position: "absolute",
    inset: 0,
    backgroundColor: "rgba(0,0,0,.6)",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  lookupTxt: { fontSize: 13, fontWeight: "600", color: "#fff" },
  overOverlay: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(229,57,53,.85)",
    borderRadius: radius.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  overTxt: { fontSize: 11, fontWeight: "700", color: "#fff" },
  vfHint: {
    fontSize: 10,
    fontWeight: "600",
    color: "rgba(255,255,255,.5)",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 10,
  },

  cartHdr: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  cartTitle: { fontSize: 13, fontWeight: "700", color: colors.ink },
  cartBadge: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    minWidth: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  cartBadgeTxt: { fontSize: 11, fontWeight: "700", color: "#fff" },
  cartList: { flex: 1 },
  emptyState: { alignItems: "center", paddingVertical: 18, gap: 6 },
  emptyTxt: { fontSize: 12, fontWeight: "500", color: colors.ink2 },

  cartItem: {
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
  itemIco: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  itemInf: { flex: 1, minWidth: 0 },
  itemName: { fontSize: 12, fontWeight: "600", color: colors.ink },
  itemUnit: { fontSize: 10, color: colors.ink2, marginTop: 1 },
  itemRight: { alignItems: "flex-end", gap: 5 },
  itemTotal: { fontSize: 13, fontWeight: "700", color: colors.primaryDark },
  qtyCtrl: { flexDirection: "row", alignItems: "center", gap: 6 },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.outline2,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnTxt: { fontSize: 16, lineHeight: 18, color: colors.ink },
  qtyVal: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
    minWidth: 18,
    textAlign: "center",
  },

  botBar: {
    padding: 10,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: colors.outline,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  totalLbl: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.ink2,
    letterSpacing: 0.8,
  },
  totalVal: { fontSize: 20, fontWeight: "800", color: colors.ink },
  priBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: radius.xl,
  },
  priBtnDisabled: { backgroundColor: colors.outline2 },
  priBtnTxt: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.2,
  },

  // Modals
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
    marginBottom: 16,
  },
  modalProductRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
    padding: 12,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
  },
  modalProductIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  modalProductName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
    lineHeight: 20,
  },
  modalProductBrand: { fontSize: 11, color: colors.ink2, marginTop: 2 },
  modalLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink2,
    marginBottom: 8,
  },
  modalSubLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.ink2,
    marginBottom: 6,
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

  snack: {
    position: "absolute",
    bottom: 90,
    left: 16,
    right: 16,
    backgroundColor: "#212121",
    borderRadius: radius.lg,
    padding: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...shadow.e3,
  },
  snackTxt: { fontSize: 12, fontWeight: "500", color: "#fff", flex: 1 },
});
