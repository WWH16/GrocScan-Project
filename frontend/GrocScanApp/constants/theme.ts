// constants/theme.js
// Mirrors the CSS variables from the SulitScan prototype exactly

export const colors = {
  primary: "#00897B",
  primaryDark: "#005F56",
  primaryLight: "#E0F2F1",
  primaryCont: "#B2DFDB",

  surface: "#FAFAFA",
  surface2: "#F0F4F4",
  surface3: "#E8EFEF",

  outline: "#E0E0E0",
  outline2: "#BDBDBD",

  ink: "#1C1B1F",
  ink2: "#546E7A",
  ink3: "#90A4AE",

  white: "#FFFFFF",

  error: "#E53935",
  errorCont: "#FFEBEE",
  warn: "#F57C00",
  warnCont: "#FFF3E0",
  ok: "#2E7D32",
  okCont: "#E8F5E9",
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 999,
};

export const shadow = {
  e1: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  e2: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  e3: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.13,
    shadowRadius: 24,
    elevation: 8,
  },
};

// Maps iconIdx (from prototype) → MaterialCommunityIcons name
export const ITEM_ICONS = [
  "food", // 0 restaurant
  "cup", // 1 local_drink
  "ice-cream", // 2 icecream
  "food-steak", // 3 lunch_dining
  "water", // 4 water_drop
  "fish", // 5 set_meal
  "pot-steam", // 6 soup_kitchen
  "food-drumstick", // 7 kebab_dining
  "cookie", // 8 cookie
  "leaf", // 9 eco
];
