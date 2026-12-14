// app/_layout.tsx
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Modal, Platform, StatusBar, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import "../global.css";
import { ErrorBoundary } from "../src/components/ErrorBoundary";
import { loadLanguage } from "../src/locales";
import { persistor, store } from "@/store";

const NetworkLogger =
  Platform.OS !== "web" ? require("react-native-network-logger").default : null;

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    InterRegular: require("../assets/fonts/regular.otf"),
    InterMedium: require("../assets/fonts/medium.otf"),
    InterBold: require("../assets/fonts/bold.otf"),
  });
  const [showLogger, setShowLogger] = useState(false);
  // إظهار زر الـ Network Logger فقط في وضع التطوير ومع ضبط المتغير لتجنب كشفه للمستخدم النهائي
  const enableLogger =
    Platform.OS !== "web" &&
    __DEV__ &&
    process.env.EXPO_PUBLIC_SHOW_NET_LOGGER === "true";

  useEffect(() => {
    const initialize = async () => {
      // Load saved language first
      await loadLanguage();

      // Hide splash screen after language is loaded and fonts are ready
      if (loaded) {
        await SplashScreen.hideAsync();
      }
    };

    initialize();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ErrorBoundary>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <SafeAreaProvider>
            <StatusBar
              barStyle="dark-content"
              backgroundColor="transparent"
              translucent
            />
            <Stack screenOptions={{ headerShown: false }} />
            {enableLogger && NetworkLogger && (
              <>
                {/* <TouchableOpacity
                  onPress={() => setShowLogger(true)}
                  activeOpacity={0.8}
                  style={{
                    position: "absolute",
                    bottom: 74,
                    right: 24,
                    backgroundColor: "#2563EB",
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 12,
                    elevation: 4,
                    zIndex: 9999,
                  }}
                >
                  <Text style={{ color: "white", fontWeight: "bold" }}>Network Log</Text>
                </TouchableOpacity> */}
                <Modal
                  visible={showLogger}
                  animationType="slide"
                  onRequestClose={() => setShowLogger(false)}
                >
                  <View style={{ flex: 1, marginTop: 120 }}>
                    <NetworkLogger theme="light" />
                    <View style={{ padding: 12 }}>
                      <TouchableOpacity
                        onPress={() => setShowLogger(false)}
                        style={{
                          backgroundColor: "#2563EB",
                          padding: 12,
                          borderRadius: 10,
                          alignItems: "center",
                        }}
                      >
                        <Text style={{ color: "white", fontWeight: "bold" }}>Close</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </Modal>
              </>
            )}
          </SafeAreaProvider>
        </PersistGate>
      </Provider>
    </ErrorBoundary>
  );
}
