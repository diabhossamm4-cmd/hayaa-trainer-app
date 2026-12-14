/**
 * Availability Detail Screen
 * Fetches and displays a single availability slot by ID
 */

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_ENDPOINTS, apiClient } from "../../src/api/apiClient";
import type { Availability } from "@/store/types";

/* ─── Helpers ─────────────────────────────────────────────── */

function getDayLabel(day_of_week: Availability["day_of_week"]): string {
  if (typeof day_of_week === "object" && day_of_week !== null) {
    return (day_of_week as { value: number; label: string }).label;
  }
  const names = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday",
  ];
  return names[day_of_week as number] ?? String(day_of_week);
}

function formatTime(time: string): string {
  return time.slice(0, 5);
}

/* ─── Row ─────────────────────────────────────────────────── */

function Row({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View className="flex-row items-center py-4 border-b border-gray-100">
      <View className="w-9 h-9 bg-blue-50 rounded-xl items-center justify-center mr-3">
        <Ionicons name={icon as any} size={18} color="#1A5CFF" />
      </View>
      <View className="flex-1">
        <Text className="text-xs text-gray-400 mb-0.5">{label}</Text>
        <Text className="text-sm font-semibold text-gray-900">{value}</Text>
      </View>
    </View>
  );
}

/* ─── Screen ──────────────────────────────────────────────── */

export default function AvailabilityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { i18n } = useTranslation();
  const router = useRouter();
  const isArabic = i18n.language === "ar";

  const [item, setItem] = useState<Availability | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const response: any = await apiClient.get(
          API_ENDPOINTS.TRAINER_AVAILABILITY.SHOW(id),
        );
        setItem(response?.data ?? response);
      } catch (e: any) {
        setError(e?.message || "Failed to load");
      } finally {
        setIsLoading(false);
      }
    })();
  }, [id]);

  /* ── Loading ── */
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#1A5CFF" />
      </SafeAreaView>
    );
  }

  /* ── Error ── */
  if (error || !item) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
        <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
        <Text className="text-gray-500 text-base mt-4 text-center">
          {error ?? (isArabic ? "لم يتم العثور على البيانات" : "Not found")}
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-6 bg-[#1A5CFF] rounded-2xl px-8 py-3"
        >
          <Text className="text-white font-semibold">
            {isArabic ? "رجوع" : "Go back"}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const dayLabel = getDayLabel(item.day_of_week);
  const start = formatTime(item.start_time);
  const end = formatTime(item.end_time);

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={24} color="black" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-900">
          {isArabic ? "تفاصيل الوقت" : "Availability Detail"}
        </Text>
        <View className="w-10" />
      </View>

      {/* Card */}
      <View className="mx-4 mt-2 bg-white border border-gray-200 rounded-2xl px-4">
        <Row
          icon="calendar-outline"
          label={isArabic ? "اليوم" : "Day"}
          value={dayLabel}
        />
        <Row
          icon="time-outline"
          label={isArabic ? "من" : "Start time"}
          value={start}
        />
        <Row
          icon="time-outline"
          label={isArabic ? "إلى" : "End time"}
          value={end}
        />
        <Row
          icon="checkmark-circle-outline"
          label={isArabic ? "الحالة" : "Status"}
          value={
            item.is_available
              ? (isArabic ? "متاح" : "Available")
              : (isArabic ? "غير متاح" : "Unavailable")
          }
        />
        {/* <View className="py-4">
          <Text className="text-xs text-gray-400 mb-0.5">
            {isArabic ? "المعرف" : "ID"}
          </Text>
          <Text className="text-xs font-mono text-gray-600">{item.id}</Text>
        </View> */}
      </View>
    </SafeAreaView>
  );
}
