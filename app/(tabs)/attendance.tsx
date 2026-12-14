/**
 * GPS Tracking / Location Screen
 * Live session tracking view — Arabic + English, className-based
 */

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { checkIn, checkOut } from "@/store/slices/attendanceSlice";
import {
  fetchTodaySessions,
  selectSessionsLoading,
  selectTodaySessions,
} from "@/store/slices/sessionsSlice";
import type { Coordinates, LocalizedString, Session } from "@/store/types";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGPSTracking } from "../../src/hooks/useGPSTracking";

/** Safely resolve a string or LocalizedString to a plain string */
const resolveStr = (
  val: string | LocalizedString | undefined,
  locale: string,
): string => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return val[locale as "ar" | "en"] || val.ar || val.en || "";
};

/* ─── Main Screen ──────────────────────────────────────────── */

export default function AttendanceScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();

  const [refreshing, setRefreshing] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [checkInStatus, setCheckInStatus] = useState<
    "idle" | "loading" | "checked_in" | "checked_out"
  >("idle");
  const [actionError, setActionError] = useState<string | null>(null);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const dispatch = useAppDispatch();
  const isArabic = i18n.language === "ar";
  const todaySessions = useAppSelector(selectTodaySessions);
  const sessionsLoading = useAppSelector(selectSessionsLoading);

  const { liveSession, isLoading: trackingLoading, error, refresh } = useGPSTracking({
    autoRefresh: true,
    refreshInterval: 10000,
  });

  /* ── live clock ── */
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /* ── load today's sessions ── */
  useEffect(() => {
    dispatch(fetchTodaySessions(undefined));
  }, [dispatch]);

  const getLocation = useCallback(async (): Promise<Coordinates> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      throw new Error("يجب السماح بالوصول إلى الموقع");
    }
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    return {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy || undefined,
    };
  }, []);

  // أقرب جلسة اليوم — بديل liveSession
  const activeSession = todaySessions[0] ?? null;

  const handleCheckIn = () => {
    const sessionId = activeSession?.id;
    if (!sessionId) return;
    const startTimeStr = activeSession?.start_time || activeSession?.startTime;
    const dateStr = activeSession?.session_date || new Date().toISOString().split("T")[0];
    let availableAt = "";
    if (startTimeStr) {
      const iso = startTimeStr.includes("T") ? startTimeStr : `${dateStr}T${startTimeStr}`;
      const sessionStart = new Date(iso);
      if (!isNaN(sessionStart.getTime())) {
        const openAt = new Date(sessionStart.getTime() - 10 * 60 * 1000);
        const h = openAt.getHours();
        const m = openAt.getMinutes().toString().padStart(2, "0");
        availableAt = `${h % 12 || 12}:${m} ${h >= 12 ? "PM" : "AM"}`;
      }
    }
    const subtitle = availableAt
      ? isArabic
        ? `سيتم فتح تسجيل الحضور في ${availableAt}\nهل تريد المتابعة الآن؟`
        : `Check-in will be available at ${availableAt}\nDo you want to proceed now?`
      : isArabic
        ? "هل تريد تسجيل حضورك الآن؟"
        : "Are you sure you want to check in?";
    Alert.alert(
      isArabic ? "تأكيد الحضور" : "Confirm Check-In",
      subtitle,
      [
        { text: isArabic ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: isArabic ? "تأكيد" : "Confirm",
          onPress: async () => {
            setCheckInStatus("loading");
            setActionError(null);
            try {
              const location = await getLocation();
              await dispatch(
                checkIn({ sessionId: String(sessionId), location, timestamp: new Date().toISOString() }),
              ).unwrap();
              setCheckInStatus("checked_in");
              setCheckInTime(new Date());
            } catch (e: any) {
              const raw = typeof e === "string" ? e : e?.message || e?.payload || "";
              const msg = raw.toLowerCase().includes("too early")
                ? isArabic ? "لا يمكن تسجيل الحضور الآن، يرجى الانتظار 10 دقائق قبل موعد الجلسة" : "Too early to check in. Please wait until 10 minutes before the session."
                : raw.toLowerCase().includes("already checked in")
                  ? isArabic ? "تم تسجيل حضورك مسبقًا" : "You have already checked in."
                  : isArabic ? "فشل تسجيل الحضور" : raw || "Failed to check in.";
              setActionError(msg);
              setCheckInStatus("idle");
            }
          },
        },
      ],
    );
  };

  const handleCheckOut = () => {
    const sessionId = activeSession?.id;
    if (!sessionId) return;
    if (checkInTime) {
      const remainingMs = 5 * 60 * 1000 - (new Date().getTime() - checkInTime.getTime());
      if (remainingMs > 0) {
        const remainingMins = Math.ceil(remainingMs / 60000);
        Alert.alert(
          isArabic ? "انتظر قليلاً" : "Please Wait",
          isArabic
            ? `يجب الانتظار ${remainingMins} ${remainingMins === 1 ? "دقيقة" : "دقائق"} قبل تسجيل الانصراف`
            : `You must wait ${remainingMins} more ${remainingMins === 1 ? "minute" : "minutes"} before checking out`,
        );
        return;
      }
    }
    Alert.alert(
      isArabic ? "تأكيد الانصراف" : "Confirm Check-Out",
      isArabic ? "هل تريد تسجيل انصرافك الآن؟" : "Are you sure you want to check out?",
      [
        { text: isArabic ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: isArabic ? "تأكيد" : "Confirm",
          onPress: async () => {
            setCheckInStatus("loading");
            setActionError(null);
            try {
              const location = await getLocation();
              await dispatch(checkOut({ sessionId: String(sessionId), location })).unwrap();
              setCheckInStatus("checked_out");
            } catch (e: any) {
              const msg = typeof e === "string" ? e : e?.message || e?.payload || "";
              setActionError(msg || (isArabic ? "فشل تسجيل الانصراف" : "Failed to check out."));
              setCheckInStatus("checked_in");
            }
          },
        },
      ],
    );
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refresh(),
      dispatch(fetchTodaySessions({ forceRefresh: true })),
    ]);
    setRefreshing(false);
  }, [refresh, dispatch]);

  const formatTime = (date: Date) =>
    date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  const formatSessionTime = (
    time: string | undefined,
    sessionDate?: string,
  ) => {
    if (!time) return "—";
    const baseDate =
      sessionDate || new Date().toISOString().split("T")[0];
    const isoCandidate = time.includes("T") ? time : `${baseDate}T${time}`;
    const parsed = new Date(isoCandidate);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleTimeString(
      i18n.language === "ar" ? "ar-EG" : "en-US",
      { hour: "numeric", minute: "2-digit", hour12: true },
    );
  };

  const getInitials = (name: string) => {
    const words = name.trim().split(" ").filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const renderSessionCard = (session: Session) => {
    const primaryClient = session.clients?.[0];
    const clientName = primaryClient
      ? resolveStr(primaryClient.name, i18n.language)
      : "";
    const locationName = resolveStr(session.location?.name, i18n.language);
    const clientAge = primaryClient?.age;
    const sessionType =
      session.clients?.length && session.clients.length > 1
        ? i18n.language === "ar" ? "جلسة جماعية" : "Group Session"
        : i18n.language === "ar" ? "جلسة خاصة" : "Private Session";
    const objectives = session.program?.objectives ?? [];
    const sessionDate =
      session.session_date ||
      session.scheduledAt?.split("T")[0] ||
      new Date().toISOString().split("T")[0];

    return (
      <TouchableOpacity
        key={session.id}
        activeOpacity={0.8}
        onPress={() => router.push(`/session/${session.id}`)}
        className="bg-[#F8F8F8] rounded-xl border border-[#BEBEBE] p-2.5 mb-3 shadow"
      >
        <View className="absolute top-0 left-0 right-0 h-[2px] bg-[#2563EB]" />

        <View className="flex-row items-center mt-0.5 mb-1.5">
          <View className="w-[34px] h-[34px] rounded-full bg-[#0A4BB3] items-center justify-center">
            <Text className="text-white font-bold text-[14px]">
              {getInitials(clientName || "")}
            </Text>
          </View>
          <View className="ml-2.5 flex-1">
            {clientName ? (
              <>
                <Text className="text-[11.5px] font-bold text-[#1F2937]">
                  {clientName}
                </Text>
                <Text className="text-[9.5px] text-[#666] mt-[1px]">
                  {clientAge ? `${clientAge} ${i18n.language === "ar" ? "سنة | " : "Years | "}` : ""}
                  {sessionType}
                </Text>
              </>
            ) : (
              <Text className="text-[11.5px] font-bold text-[#1F2937]">
                {sessionType}
              </Text>
            )}
          </View>
        </View>

        <View className="h-[1px] bg-[#D9DDE6] mb-2" />

        <View className="flex-row justify-between items-start mb-1.5">
          <Text className="text-[11px] text-[#222]">{i18n.language === "ar" ? "الوقت:" : "Time:"}</Text>
          <Text className="text-[10.7px] text-[#2563EB] font-medium text-right">
            {formatSessionTime(session.start_time || session.startTime, sessionDate)} –{" "}
            {formatSessionTime(session.end_time || session.endTime, sessionDate)}
          </Text>
        </View>

        <View className="flex-row justify-between items-start mb-1.5">
          <Text className="text-[11px] text-[#222]">{i18n.language === "ar" ? "الموقع:" : "Location:"}</Text>
          <Text
            className="text-[10.7px] text-[#2563EB] font-medium text-right"
            style={{ maxWidth: "65%" }}
          >
            {locationName || "N/A"}
          </Text>
        </View>

        <View className="flex-row justify-between items-start mb-1.5">
          <Text className="text-[11px] text-[#222]">{i18n.language === "ar" ? "المدة:" : "Duration:"}</Text>
          <Text className="text-[10.7px] text-[#2563EB] font-medium text-right">
            {session.duration || 60} {i18n.language === "ar" ? "دقيقة" : "Min"}
          </Text>
        </View>

        {objectives.length > 0 && (
          <View className="mt-1 bg-[#F2F4F7] rounded-[10px] border-l-4 border-[#2563EB] py-1.5 px-2">
            <Text className="text-[10px] text-[#2563EB] font-bold mb-0.5">
              {i18n.language === "ar" ? "أهداف الجلسة" : "Session Objectives"}
            </Text>
            {objectives.slice(0, 3).map((obj, idx) => (
              <Text key={idx} className="text-[9px] text-[#374151] mb-[1px]">
                • {obj}
              </Text>
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  /* ── full-screen loading ── */
  if (trackingLoading && !liveSession) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#1A5CFF" />
        <Text className="mt-4 text-sm text-[#6B7280]">
          {t("gpsTracking.loading")}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-[#F9FAFB]">
      {/* ── Blue gradient header ── */}
      <LinearGradient
        colors={["#1A5CFF", "#3B82F6"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ paddingBottom: 20 }}
      >
        <SafeAreaView edges={["top"]} style={{ paddingHorizontal: 16 }}>
          {/* Title row */}
          <View className="flex-row items-center gap-2.5 mt-2">
            <Ionicons name="navigate" size={24} color="white" />
            <Text className="text-2xl font-bold text-white tracking-wider">
              {t("gpsTracking.title")}
            </Text>
          </View>

          {/* Subtitle */}
          <Text className="text-sm text-white/80 mt-1 ml-8">
            {t("gpsTracking.subtitle")}
          </Text>

          {/* Stats cards row */}
          <View className="flex-row mt-5 gap-3">
            {/* Active */}
            {/* <View className="flex-1 bg-black/20 rounded-xl py-3 px-4">
              <Text className="text-xs text-white/80 mb-1">
                {t("gpsTracking.active")}
              </Text>
              <Text className="text-lg font-bold text-white">
                {liveSession?.activeSwimmers ?? 0}
              </Text>
            </View> */}

            {/* Avg Speed */}
            {/* <View className="flex-1 bg-black/20 rounded-xl py-3 px-4">
              <Text className="text-xs text-white/80 mb-1">
                {t("gpsTracking.avgSpeed")}
              </Text>
              <Text className="text-lg font-bold text-white">
                {liveSession?.avgSpeed?.toFixed(1) ?? "0.0"}{" "}
                {t("gpsTracking.speedUnit")}
              </Text>
            </View> */}

            {/* Time */}
            <View className="flex-1 justify-center items-center bg-black/20 rounded-xl py-3 px-4">
              <Text className="text-xs text-white/80 mb-1">
                {t("gpsTracking.time")}
              </Text>
              <Text className="text-lg font-bold text-white">
                {formatTime(currentTime)}
              </Text>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* ── Scrollable body ── */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: tabBarHeight + 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Error banner */}
        {!!error && (
          <View className="mx-4 mt-4 flex-row items-center bg-red-50 border border-red-200 p-3 rounded-xl gap-2">
            <Ionicons name="alert-circle" size={20} color="#EF4444" />
            <Text className="flex-1 text-sm text-red-600">{error}</Text>
            <TouchableOpacity
              onPress={onRefresh}
              className="bg-red-100 px-3 py-1 rounded-lg"
            >
              <Text className="text-xs text-red-600 font-medium">↺</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Check-in / Check-out card */}
        <View
          className="mx-4 mt-4 bg-white rounded-2xl p-4"
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}
        >
          <View className="flex-row items-center mb-3 gap-2">
            <Ionicons name="finger-print" size={20} color="#1A5CFF" />
            <Text className="text-base font-semibold text-[#111827]">
              {t("attendance.myAttendance")}
            </Text>
            {checkInStatus === "checked_in" && (
              <View className="ml-auto flex-row items-center bg-green-100 px-2.5 py-1 rounded-full gap-1">
                <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                <Text className="text-xs font-medium text-green-700">
                  {t("attendance.checkedIn")}
                </Text>
              </View>
            )}
            {checkInStatus === "checked_out" && (
              <View className="ml-auto flex-row items-center bg-gray-100 px-2.5 py-1 rounded-full gap-1">
                <Ionicons name="checkmark-circle" size={14} color="#6B7280" />
                <Text className="text-xs font-medium text-gray-600">
                  {t("attendance.checkedOut")}
                </Text>
              </View>
            )}
          </View>

          {checkInStatus === "loading" ? (
            <View className="items-center py-3">
              <ActivityIndicator size="small" color="#1A5CFF" />
            </View>
          ) : checkInStatus === "checked_out" ? null : checkInStatus ===
            "checked_in" ? (
            <TouchableOpacity
              onPress={handleCheckOut}
              disabled={!activeSession}
              className="flex-row items-center justify-center bg-red-500 rounded-xl py-3 gap-2"
              style={{ opacity: activeSession ? 1 : 0.5 }}
            >
              <Ionicons name="log-out-outline" size={18} color="white" />
              <Text className="text-white font-semibold text-sm">
                {t("attendance.checkOut")}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handleCheckIn}
              disabled={!activeSession}
              className="flex-row items-center justify-center bg-[#1A5CFF] rounded-xl py-3 gap-2"
              style={{ opacity: activeSession ? 1 : 0.5 }}
            >
              <Ionicons name="log-in-outline" size={18} color="white" />
              <Text className="text-white font-semibold text-sm">
                {t("attendance.checkIn")}
              </Text>
            </TouchableOpacity>
          )}

          {!!actionError && (
            <View className="flex-row items-center mt-3 bg-red-50 border border-red-200 p-2.5 rounded-xl gap-2">
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text className="flex-1 text-xs text-red-600">{actionError}</Text>
            </View>
          )}
        </View>

        {/* Location card */}
        {liveSession?.facility && (
          <View
            className="mx-4 mt-4 rounded-2xl overflow-hidden bg-white"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <View className="flex-row items-center p-4">
              <View className="w-12 h-12 rounded-full bg-[#1A5CFF] items-center justify-center mr-3">
                <Ionicons name="locate" size={22} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-semibold text-[#111827]">
                  {liveSession.facility.name}
                </Text>
                <Text
                  className="text-[13px] text-[#6B7280] mt-0.5"
                  numberOfLines={1}
                >
                  {liveSession.facility.address}
                </Text>
              </View>
              <TouchableOpacity
                className="ml-2"
                onPress={() => {
                  const { latitude, longitude, address, name } =
                    liveSession.facility!;
                  const query =
                    latitude && longitude
                      ? `${latitude},${longitude}`
                      : encodeURIComponent(String(address || name || ""));
                  Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${query}`,
                  );
                }}
              >
                <Ionicons name="navigate-circle" size={36} color="#1A5CFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Sessions section */}
        <View className="mx-4 mt-6">
          <View className="flex-row items-center mb-4 gap-2">
            <MaterialCommunityIcons name="swim" size={22} color="#374151" />
            <Text className="text-base font-semibold text-[#374151]">
              {t("attendance.todaySessions")}
            </Text>
          </View>

          {sessionsLoading && todaySessions.length === 0 ? (
            <View className="items-center py-4">
              <ActivityIndicator size="small" color="#1A5CFF" />
            </View>
          ) : todaySessions.length === 0 ? (
            <Text className="text-center text-sm text-[#6B7280]">
              {t("schedule.noSessions")}
            </Text>
          ) : (
            todaySessions.map(renderSessionCard)
          )}
        </View>
      </ScrollView>
    </View>
  );
}
