import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "./src/auth";
import { theme } from "./src/theme";
import { LoginScreen, RegisterScreen } from "./src/screens/AuthScreens";
import { ForgotScreen } from "./src/screens/ForgotScreen";
import { DashboardScreen, TasksScreen, CardsScreen, SettingsScreen } from "./src/screens/MainScreens";

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: theme.canvas, primary: theme.brand },
};

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS: Record<string, string> = {
  Pano: "🏠",
  Görevler: "✅",
  Kartlar: "🗂️",
  Ayarlar: "⚙️",
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.brand,
        tabBarInactiveTintColor: theme.inkSoft,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.line },
        tabBarIcon: ({ color }) => (
          <Text style={{ fontSize: 20, color }}>{TAB_ICONS[route.name] ?? "•"}</Text>
        ),
      })}
    >
      <Tab.Screen name="Pano" component={DashboardScreen} />
      <Tab.Screen name="Görevler" component={TasksScreen} />
      <Tab.Screen name="Kartlar" component={CardsScreen} />
      <Tab.Screen name="Ayarlar" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.brand} />
        <Text style={styles.loading}>Quby.si</Text>
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.canvas } }}>
      {user ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen
            name="Forgot"
            component={ForgotScreen}
            options={{ contentStyle: { backgroundColor: theme.canvas } }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="dark" />
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: theme.canvas },
  loading: { fontSize: 18, fontWeight: "700", color: theme.ink },
});
