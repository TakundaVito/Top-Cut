import { Stack, type ErrorBoundaryProps } from "expo-router";
import { View, Text, Pressable } from "react-native";
import { theme } from "../theme";
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
        justifyContent: "center",
        padding: 28,
        gap: 20,
      }}
    >
      <Text style={{ color: theme.text, fontSize: 26, fontWeight: "700" }}>
        Let’s try that again
      </Text>
      <Text style={{ color: theme.muted, fontSize: 16 }}>
        This screen couldn’t load. Reload it, then check your appointments
        before trying a booking again.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={retry}
        style={{ backgroundColor: theme.accent, padding: 18, borderRadius: 10 }}
      >
        <Text style={{ color: theme.accentInk, fontWeight: "700" }}>
          Reload screen
        </Text>
      </Pressable>
    </View>
  );
}
export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
      }}
    />
  );
}
