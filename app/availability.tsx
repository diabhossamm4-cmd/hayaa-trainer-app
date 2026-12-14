/**
 * Availability Screen
 * Trainer's availability management — redesigned UI
 * Calendar strip + single-select slot + bulk POST
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_ENDPOINTS, apiClient } from "../src/api/apiClient";

import type { Availability, DayOfWeekName } from "@/store/types";

/* ─── Constants ─────────────────────────────────────────────── */

const MONTH_ABBRS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTH_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAY_ABBRS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const DAY_OF_WEEK_STRINGS: DayOfWeekName[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const TIME_SLOTS = [
  { start: "08:00", end: "09:00", display: "8 AM - 9 AM" },
  { start: "10:00", end: "11:00", display: "10 AM - 11 AM" },
  { start: "12:00", end: "13:00", display: "12 PM - 1 PM" },
  { start: "15:00", end: "16:00", display: "3 PM - 4 PM" },
  { start: "17:00", end: "18:00", display: "5 PM - 6 PM" },
  { start: "19:00", end: "20:00", display: "7 PM - 8 PM" },
];

/* ─── Types ─────────────────────────────────────────────────── */

interface CalendarDay {
  date: Date;
  dateNumber: number;
  monthAbbr: string;
  dayAbbr: string;
  dayOfWeekNumber: number;
  dayOfWeekString: DayOfWeekName;
}

interface BulkAvailabilityItem {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

/* ─── Helpers ───────────────────────────────────────────────── */

const slotKey = (start: string, end: string) => `${start}|${end}`;

function generateCalendarDays(): CalendarDay[] {
  const days: CalendarDay[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dow = d.getDay();
    days.push({
      date: d,
      dateNumber: d.getDate(),
      monthAbbr: MONTH_ABBRS[d.getMonth()],
      dayAbbr: DAY_ABBRS[dow],
      dayOfWeekNumber: dow,
      dayOfWeekString: DAY_OF_WEEK_STRINGS[dow],
    });
  }
  return days;
}

/* ─── Screen ─────────────────────────────────────────────────── */

export default function AvailabilityScreen() {
  const { i18n } = useTranslation();
  const router = useRouter();
  const isArabic = i18n.language === "ar";

  const [calendarDays] = useState<CalendarDay[]>(() => generateCalendarDays());
  const [selectedDate, setSelectedDate] = useState<CalendarDay | null>(null);
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());
  const [existingAvailabilities, setExistingAvailabilities] = useState<
    Availability[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAvailability = useCallback(async () => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_AVAILABILITY.LIST,
      );
      const data = response?.data || response;
      setExistingAvailabilities(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error("Error fetching availability:", error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setSelectedDate(calendarDays[0]);
    fetchAvailability();
  }, [calendarDays, fetchAvailability]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAvailability();
  }, [fetchAvailability]);

  const existingSlotsForDay = useMemo(() => {
    if (!selectedDate) return new Set<string>();
    return new Set(
      existingAvailabilities
        .filter((a) => {
          const val =
            typeof a.day_of_week === "object" && a.day_of_week !== null
              ? (a.day_of_week as { value: number; label: string }).value
              : (a.day_of_week as number);
          return val === selectedDate.dayOfWeekNumber;
        })
        .map((a) => slotKey(a.start_time.slice(0, 5), a.end_time.slice(0, 5))),
    );
  }, [selectedDate, existingAvailabilities]);

  const toggleSlot = (slot: (typeof TIME_SLOTS)[number]) => {
    const key = slotKey(slot.start, slot.end);
    setSelectedSlots((prev) => {
      if (prev.has(key)) return new Set();
      return new Set([key]);
    });
  };

  const handleConfirm = async () => {
    if (!selectedDate) return;
    if (selectedSlots.size === 0) {
      Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic
          ? "اختر وقتًا واحدًا على الأقل"
          : "Please select at least one time slot",
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const availabilities: BulkAvailabilityItem[] = [];
      selectedSlots.forEach((key) => {
        const [start, end] = key.split("|");
        availabilities.push({
          day_of_week: selectedDate.dayOfWeekNumber,
          start_time: `${start}:00`,
          end_time: `${end}:00`,
        });
      });
      await apiClient.post(
        API_ENDPOINTS.TRAINER_AVAILABILITY.CREATE,
        { availabilities },
        { headers: { "Content-Type": "application/json" } },
      );
      Alert.alert(
        isArabic ? "تم" : "Success",
        isArabic ? "تم حفظ المواعيد بنجاح" : "Availability saved successfully",
        [
          {
            text: isArabic ? "حسناً" : "OK",
            onPress: () => router.push("/availability-list" as any),
          },
        ],
      );
      setSelectedSlots(new Set());
      fetchAvailability();
    } catch (error: any) {
      Alert.alert(
        isArabic ? "خطأ" : "Error",
        error?.message ||
          (isArabic ? "فشل الحفظ" : "Failed to save availability"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const dateHeader = selectedDate
    ? `${selectedDate.dateNumber} ${MONTH_FULL[selectedDate.date.getMonth()]}, ${selectedDate.date.getFullYear()}`
    : "";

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
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ── Header ── */}
        <View className="px-6 py-4 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            // className="w-10 h-10 items-center justify-center"
            className="w-9 h-9 rounded-full bg-black/10 items-center justify-center mb-3"
          >
            <Ionicons name="chevron-back" size={20} color="black" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-gray-900">
            {isArabic ? "أوقات التوفر" : "Availability"}
          </Text>
          <View className="w-10" />
        </View>

        {/* ── Calendar Strip ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 8,
            gap: 18,
          }}
        >
          {calendarDays.map((day) => {
            const isSelected = selectedDate?.dateNumber === day.dateNumber;
            const color = isSelected ? "#1A5CFF" : "#818181";
            return (
              <TouchableOpacity
                key={day.dateNumber}
                onPress={() => {
                  setSelectedDate(day);
                  setSelectedSlots(new Set());
                }}
                style={{ alignItems: "center", gap: 3, width: 38 }}
              >
                <Text style={{ fontSize: 10, textAlign: "center", color }}>
                  {day.monthAbbr}
                </Text>
                <Text style={{ fontSize: 16, color }}>{day.dateNumber}</Text>
                <Text style={{ fontSize: 10, textAlign: "center", color }}>
                  {day.dayAbbr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── Date heading ── */}
        <View className="px-6 mt-5 mb-2" style={{ gap: 6 }}>
          <Text style={{ fontSize: 14, color: "#1A5CFF" }}>{dateHeader}</Text>
          <Text
            style={{
              fontSize: 14,
              color: "#171717",
              textTransform: "capitalize",
            }}
          >
            {isArabic ? "الأوقات المتاحة" : "time slots available"}
          </Text>
        </View>

        {/* ── Time Slots Grid ── */}
        <View
          className="px-4 mb-6"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}
        >
          {TIME_SLOTS.map((slot) => {
            const key = slotKey(slot.start, slot.end);
            const isSelected = selectedSlots.has(key);
            const isSaved = existingSlotsForDay.has(key);
            return (
              <TouchableOpacity
                key={key}
                onPress={() => !isSaved && toggleSlot(slot)}
                disabled={isSaved}
                style={{
                  width: "47%",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 14,
                  borderRadius: 10,
                  backgroundColor: isSaved
                    ? "#E8F5E9"
                    : isSelected
                      ? "#1A5CFF"
                      : "white",
                  borderWidth: 1,
                  borderColor: isSaved
                    ? "#86EFAC"
                    : isSelected
                      ? "#1A5CFF"
                      : "#D1D5DB",
                }}
              >
                <Ionicons
                  name="time-outline"
                  size={22}
                  color={isSaved ? "#16A34A" : isSelected ? "white" : "#1A5CFF"}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "500",
                    color: isSaved
                      ? "#16A34A"
                      : isSelected
                        ? "white"
                        : "#171717",
                  }}
                >
                  {slot.display}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Your Location ── */}
        {/* <View className="px-4 mb-6">
          <Text className="text-base font-bold text-gray-900 mb-3">
            {isArabic ? "موقعك" : "Your Location"}
          </Text>
          <View className="flex-row items-center bg-gray-100 rounded-2xl px-4 py-3 border border-gray-200">
            <Ionicons name="location-outline" size={20} color="#6B7280" />
            <TextInput
              className="flex-1 ml-3 text-sm text-gray-800"
              placeholder={
                isArabic ? "أدخل موقعك..." : "Enter your location..."
              }
              value={locationText}
              onChangeText={setLocationText}
              placeholderTextColor="#9CA3AF"
            />
            <TouchableOpacity
              onPress={handleDetectLocation}
              disabled={isLocating}
            >
              {isLocating ? (
                <ActivityIndicator size="small" color="#1A5CFF" />
              ) : (
                <Ionicons name="add-circle-outline" size={26} color="#1A5CFF" />
              )}
            </TouchableOpacity>
          </View>
        </View> */}

        {/* ── Confirm Button ── */}
        <View className="px-4 my-4">
          <TouchableOpacity
            onPress={handleConfirm}
            disabled={isSubmitting || selectedSlots.size === 0}
            className={`rounded-2xl py-4 items-center justify-center ${
              isSubmitting || selectedSlots.size === 0
                ? "bg-gray-300"
                : "bg-[#1A5CFF]"
            }`}
          >
            {isSubmitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-lg">
                {isArabic ? "تأكيد" : "Confirm"}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
