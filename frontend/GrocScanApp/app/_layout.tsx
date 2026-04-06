import {
  Poppins_400Regular,
  Poppins_600Bold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { Stack } from "expo-router";

export default function Layout() {
  let [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600Bold,
    Poppins_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="scanner" />
      <Stack.Screen name="history" />
    </Stack>
  );
}
