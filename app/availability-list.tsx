/**
 * Availability List Screen
 * Displays saved availability slots with a button to add new ones
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_ENDPOINTS, apiClient } from "../src/api/apiClient";
import type { Availability } from "@/store/types";

/* ─── Helpers ─────────────────────────────────────────────── */

function getDayLabel(day_of_week: Availability["day_of_week"]): string {
  if (typeof day_of_week === "object" && day_of_week !== null) {
    return (day_of_week as { value: number; label: string }).label;
  }
  const names = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return names[day_of_week as number] ?? String(day_of_week);
}

/* ─── Screen ──────────────────────────────────────────────── */

export default function AvailabilityListScreen() {
  const { i18n } = useTranslation();
  const router = useRouter();
  const isArabic = i18n.language === "ar";

  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAvailability = useCallback(async () => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_AVAILABILITY.LIST,
      );
      const data = response?.data || response;
      setAvailabilities(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error("Error fetching availability:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchAvailability();
    }, [fetchAvailability]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAvailability();
  }, [fetchAvailability]);

  /* ── Render ── */

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#1A5CFF" />
        <Text className="mt-4 text-gray-500">
          {isArabic ? "جاري التحميل..." : "Loading..."}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile")}
            className="w-9 h-9 rounded-full bg-black/10 items-center justify-center mb-3"
          >
            <Ionicons name="chevron-back" size={20} color="black" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-900">
          {isArabic ? "أوقات التوفر" : "Availability"}
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/availability" as any)}
          className="w-9 h-9 rounded-full bg-black/10 items-center justify-center mb-3"
        >
          <Ionicons name="add" size={24} color="#1A5CFF" />
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={availabilities}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          availabilities.length === 0
            ? { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 24 }
            : { paddingHorizontal: 16, paddingBottom: 24, gap: 12 }
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View className="items-center">
            <Ionicons name="calendar-outline" size={56} color="#D1D5DB" />
            <Text className="text-gray-400 text-base mt-4 text-center">
              {isArabic ? "لا يوجد أوقات محددة" : "No availability set"}
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/availability" as any)}
              className="mt-6 bg-[#1A5CFF] rounded-2xl px-8 py-3"
            >
              <Text className="text-white font-semibold text-sm">
                {isArabic ? "إضافة أوقات" : "Add Availability"}
              </Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => {
          const dayLabel = getDayLabel(item.day_of_week);
          const start = item.start_time.slice(0, 5);
          const end = item.end_time.slice(0, 5);

          return (
            <TouchableOpacity
              onPress={() => router.push(`/availability/${item.id}` as any)}
              className="bg-white border border-gray-200 rounded-2xl px-4 py-4 flex-row items-center"
            >
              <View className="w-10 h-10 bg-blue-50 rounded-xl items-center justify-center mr-3">
                <Ionicons name="time-outline" size={22} color="#1A5CFF" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-900">
                  {dayLabel}
                </Text>
                <Text className="text-sm text-gray-500 mt-0.5">
                  {start} – {end}
                </Text>
                {/* <Text className="text-xs text-gray-400 mt-1" numberOfLines={1}>
                  {item.id}
                </Text> */}
              </View>
              <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}
