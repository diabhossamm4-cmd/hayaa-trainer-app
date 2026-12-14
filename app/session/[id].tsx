/**
 * Session Details Screen
 * Loads from GET /trainer/session/{id}
 * Supports: Check-In, Check-Out (GPS), Attendance Checklist, Submit Attendance
 */
//remove complte button for the check in and check out and replace it with a status that shows if the trainer is checked in or not and if checked in show the check out button and if checked out show a message that says attendance complete

import { useAppDispatch } from "@/store/hooks";
import { checkIn, checkOut } from "@/store/slices/attendanceSlice";
import type {
    ApiSession,
    Client,
    ClientAttendanceStatus,
    Coordinates,
    Session,
} from "@/store/types";
import { getLocalizedName, mapApiSessionToSession } from "@/store/types";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    ActivityIndicator,
    Alert,
    Linking,
    RefreshControl,

    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { API_ENDPOINTS, apiClient } from "../../src/api/apiClient";

/* ─── Types ─────────────────────────────────────────────────── */

type CheckInStatus = "idle" | "loading" | "checked_in" | "checked_out";
type AttendanceMap = Record<string, ClientAttendanceStatus>;
type LateMinutesMap = Record<string, string>;

/* ─── Helpers ───────────────────────────────────────────────── */

const getStatusColors = (status: string) => {
  switch (status) {
    case "scheduled":
      return { bg: "bg-blue-100", text: "text-blue-800" };
    case "in_progress":
      return { bg: "bg-amber-100", text: "text-amber-800" };
    case "completed":
      return { bg: "bg-green-100", text: "text-green-800" };
    case "cancelled":
      return { bg: "bg-red-100", text: "text-red-800" };
    case "postponed":
      return { bg: "bg-orange-100", text: "text-orange-800" };
    default:
      return { bg: "bg-gray-100", text: "text-gray-700" };
  }
};

const getClientName = (client: Client, lang: string): string => {
  if (!client.name) {
    const first = client.first_name
      ? typeof client.first_name === "string"
        ? client.first_name
        : getLocalizedName(client.first_name, lang as "ar" | "en")
      : "";
    const last = client.last_name
      ? typeof client.last_name === "string"
        ? client.last_name
        : getLocalizedName(client.last_name, lang as "ar" | "en")
      : "";
    return [first, last].filter(Boolean).join(" ") || "—";
  }
  if (typeof client.name === "string") return client.name;
  return getLocalizedName(client.name as any, lang as "ar" | "en") || "—";
};

const getInitials = (name: string): string => {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();
};

/* ─── Attendance Status Selector ────────────────────────────── */

const STATUSES: {
  key: ClientAttendanceStatus;
  en: string;
  ar: string;
  color: string;
  selectedBg: string;
}[] = [
  {
    key: "present",
    en: "Present",
    ar: "حاضر",
    color: "text-green-700",
    selectedBg: "bg-green-500",
  },
  {
    key: "absent",
    en: "Absent",
    ar: "غائب",
    color: "text-red-700",
    selectedBg: "bg-red-500",
  },
  {
    key: "late",
    en: "Late",
    ar: "متأخر",
    color: "text-amber-700",
    selectedBg: "bg-amber-500",
  },
];

interface AttendanceItemProps {
  client: Client;
  status: ClientAttendanceStatus;
  lateMinutes: string;
  onChange: (status: ClientAttendanceStatus) => void;
  onLateMinutesChange: (minutes: string) => void;
  isArabic: boolean;
  lang: string;
}

const AttendanceItem = ({
  client,
  status,
  lateMinutes,
  onChange,
  onLateMinutesChange,
  isArabic,
  lang,
}: AttendanceItemProps) => {
  const name = getClientName(client, lang);
  const initials = getInitials(name);

  return (
    <View className="py-3 border-b border-gray-100">
      <View className="flex-row items-center">
        {/* Avatar */}
        <View className="w-10 h-10 rounded-full bg-[#1A5CFF] items-center justify-center mr-3">
          <Text className="text-sm font-bold text-white">{initials}</Text>
        </View>

        {/* Name */}
        <Text className="flex-1 text-sm font-medium text-gray-900 mr-2" numberOfLines={1}>
          {name}
        </Text>

        {/* Status selector */}
        <View className="flex-row gap-1">
          {STATUSES.map((s) => (
            <TouchableOpacity
              key={s.key}
              onPress={() => onChange(s.key)}
              className={`px-2 py-1 rounded-lg ${status === s.key ? s.selectedBg : "bg-gray-100"}`}
            >
              <Text className={`text-xs font-semibold ${status === s.key ? "text-white" : s.color}`}>
                {isArabic ? s.ar : s.en}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Late minutes input */}
      {status === "late" && (
        <View className="flex-row items-center mt-2 ml-13 gap-2">
          <TextInput
            value={lateMinutes}
            onChangeText={onLateMinutesChange}
            keyboardType="numeric"
            placeholder={isArabic ? "دقائق التأخير" : "Minutes late"}
            placeholderTextColor="#9CA3AF"
            className="flex-1 border border-amber-300 bg-amber-50 rounded-lg px-3 py-1.5 text-sm text-gray-800"
          />
          <Text className="text-xs text-gray-500">{isArabic ? "دقيقة" : "min"}</Text>
        </View>
      )}
    </View>
  );
};

/* ─── Screen ─────────────────────────────────────────────────── */

export default function SessionDetailsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isArabic = i18n.language === "ar";
  const lang = i18n.language;

  /* ── Session state ── */
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  /* ── Check-in/out state ── */
  const [checkInStatus, setCheckInStatus] = useState<CheckInStatus>("idle");
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);

  /* ── Attendance state ── */
  const [attendanceMap, setAttendanceMap] = useState<AttendanceMap>({});
  const [lateMinutesMap, setLateMinutesMap] = useState<LateMinutesMap>({});
  const [isSubmittingAttendance, setIsSubmittingAttendance] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [attendanceSubmitted, setAttendanceSubmitted] = useState(false);
  const dispatch = useAppDispatch();

  /* ── Fetch session ── */
  const fetchSession = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const resp: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_SESSIONS.SHOW(id),
      );
      const data = mapApiSessionToSession((resp?.data || resp) as ApiSession);
      setSession(data);
      setError(null);
    } catch (e: any) {
      setError(
        e.message || (isArabic ? "فشل تحميل الجلسة" : "Failed to load session"),
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [id, isArabic]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  /* ── Initialize attendance map when session loads ── */
  useEffect(() => {
    if (session?.clients?.length) {
      const init: AttendanceMap = {};
      session.clients.forEach((c) => {
        init[c.id] = "present";
      });
      setAttendanceMap(init);
    }
  }, [session]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchSession();
  }, [fetchSession]);

  /* ── Google Maps ── */
  const openMaps = () => {
    if (!session) return;
    const { latitude, longitude, address, name } = session.location;
    const query =
      latitude !== 0 && longitude !== 0
        ? `${latitude},${longitude}`
        : encodeURIComponent(address || name || "");
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  /* ── Check-In ── */
  const getLocation = async (): Promise<Coordinates> => {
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
  };

  const getCheckInExpiredMessage = (): string | null => {
    if (!session) return null;
    const dateStr = session.session_date;
    const endTimeStr = session.end_time || session.endTime;
    const startTimeStr = session.start_time || session.startTime;
    const timeStr = endTimeStr || startTimeStr;
    if (!dateStr || !timeStr) return null;
    const sessionEnd = new Date(`${dateStr}T${timeStr}`);
    const twoHoursAfterEnd = new Date(sessionEnd.getTime() + 2 * 60 * 60 * 1000);
    const now = new Date();
    if (now <= twoHoursAfterEnd) return null;
    const diffMs = now.getTime() - sessionEnd.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    if (diffHours >= 24) {
      const days = Math.floor(diffHours / 24);
      return isArabic
        ? `انتهت الجلسة منذ ${days} ${days === 1 ? "يوم" : "أيام"}`
        : `Session ended ${days} ${days === 1 ? "day" : "days"} ago`;
    }
    if (diffHours >= 1) {
      return isArabic
        ? `انتهت الجلسة منذ ${diffHours} ${diffHours === 1 ? "ساعة" : "ساعات"}`
        : `Session ended ${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
    }
    return isArabic
      ? `انتهت الجلسة منذ ${diffMins} دقيقة`
      : `Session ended ${diffMins} ${diffMins === 1 ? "minute" : "minutes"} ago`;
  };

  const getCheckInErrorMessage = (message: string): string => {
    const msg = message?.toLowerCase() || "";
    if (msg.includes("too early")) {
      return isArabic
        ? "لا يمكن تسجيل الحضور الآن، يرجى الانتظار 10 دقائق قبل موعد الجلسة"
        : "Too early to check in. Please wait until 10 minutes before the session.";
    }
    if (msg.includes("already checked in")) {
      return isArabic ? "تم تسجيل حضورك مسبقًا" : "You have already checked in.";
    }
    return isArabic ? "فشل تسجيل الحضور" : message || "Failed to check in.";
  };

  const getCheckInAvailableTime = (): string => {
    const dateStr = session?.session_date;
    const startTimeStr = session?.start_time || session?.startTime;
    if (!dateStr || !startTimeStr) return "";
    const sessionStart = new Date(`${dateStr}T${startTimeStr}`);
    const openAt = new Date(sessionStart.getTime() - 10 * 60 * 1000);
    const h = openAt.getHours();
    const m = openAt.getMinutes().toString().padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${m} ${ampm}`;
  };

  const handleCheckIn = async () => {
    const availableAt = getCheckInAvailableTime();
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
            setCheckInError(null);
            try {
              const location = await getLocation();
              await dispatch(
                checkIn({
                  sessionId: id!,
                  location,
                  timestamp: new Date().toISOString(),
                }),
              ).unwrap();
              setCheckInStatus("checked_in");
              setCheckInTime(new Date());
            } catch (e: any) {
              const msg = typeof e === "string" ? e : e?.message || e?.payload || "";
              setCheckInError(getCheckInErrorMessage(msg));
              setCheckInStatus("idle");
            }
          },
        },
      ],
    );
  };

  /* ── Check-Out ── */
  const handleCheckOut = async () => {
    if (checkInTime) {
      const elapsedMs = new Date().getTime() - checkInTime.getTime();
      const remainingMs = 5 * 60 * 1000 - elapsedMs;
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
            setCheckInError(null);
            try {
              const location = await getLocation();
              await dispatch(
                checkOut({
                  sessionId: id!,
                  location,
                }),
              ).unwrap();
              setCheckInStatus("checked_out");
            } catch (e: any) {
              const msg = typeof e === "string" ? e : e?.message || e?.payload || "";
              setCheckInError(msg || (isArabic ? "فشل تسجيل الانصراف" : "Failed to check out."));
              setCheckInStatus("checked_in");
            }
          },
        },
      ],
    );
  };

  /* ── Submit Attendance ── */
  const handleSubmitAttendance = () => {
    if (!session?.clients?.length) return;
    Alert.alert(
      isArabic ? "تأكيد الإرسال" : "Confirm Submission",
      isArabic
        ? "هل أنت متأكد من إرسال سجل الحضور؟"
        : "Are you sure you want to submit attendance?",
      [
        { text: isArabic ? "إلغاء" : "Cancel", style: "cancel" },
        { text: isArabic ? "إرسال" : "Submit", onPress: submitAttendance },
      ],
    );
  };

  const submitAttendance = async () => {
    if (!session?.clients?.length) return;
    setIsSubmittingAttendance(true);
    setAttendanceError(null);
    try {
      const resp: any = await apiClient.post(API_ENDPOINTS.ATTENDANCE.CREATE, {
        session_id: id!,
        details: session.clients.map((c) => {
          const status = attendanceMap[c.id] || "present";
          const detail: Record<string, any> = { client_id: c.id, attendance_status: status };
          if (status === "late") {
            detail.late_minutes = parseInt(lateMinutesMap[c.id] || "0", 10) || 0;
          }
          return detail;
        }),
      });

      const respMsg: string = resp?.message || resp?.data?.message || "";
      const isSuccess: boolean = resp?.success ?? resp?.data?.success ?? true;

      if (!isSuccess || respMsg.toLowerCase().includes("cannot record") || respMsg.toLowerCase().includes("before session ends")) {
        setAttendanceError(
          isArabic
            ? "لا يمكن تسجيل الحضور قبل انتهاء الجلسة"
            : "Attendance can only be recorded after the session ends",
        );
        return;
      }

      setAttendanceSubmitted(true);
      Alert.alert(
        isArabic ? "تم" : "Success",
        isArabic
          ? "تم تسجيل الحضور بنجاح"
          : "Attendance submitted successfully",
      );
    } catch (e: any) {
      const msg: string = e?.message || e?.data?.message || "";
      if (msg.toLowerCase().includes("before session ends") || msg.toLowerCase().includes("cannot record")) {
        setAttendanceError(
          isArabic
            ? "لا يمكن تسجيل الحضور قبل انتهاء الجلسة"
            : "Attendance can only be recorded after the session ends",
        );
      } else {
        setAttendanceError(msg || (isArabic ? "حدث خطأ" : "Something went wrong"));
      }
    } finally {
      setIsSubmittingAttendance(false);
    }
  };

  /* ── Format helpers ── */
  const formatTime = (t: string) => {
    if (!t) return "";
    // t is "HH:MM:SS" or "HH:MM"
    const parts = t.split(":");
    const h = parseInt(parts[0]);
    const m = parts[1] || "00";
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${m} ${ampm}`;
  };

  /* ── Loading ── */
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#1A5CFF" />
        <Text className="mt-4 text-sm text-gray-500">
          {isArabic ? "جاري التحميل..." : "Loading..."}
        </Text>
      </SafeAreaView>
    );
  }

  /* ── Error ── */
  if (error && !session) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="px-6 py-4 flex-row items-center">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={24} color="black" />
          </TouchableOpacity>
        </View>
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
          <Text className="text-lg font-semibold text-gray-800 mt-4 text-center">
            {error}
          </Text>
          <TouchableOpacity
            onPress={fetchSession}
            className="mt-6 bg-[#1A5CFF] px-8 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold">
              {isArabic ? "إعادة المحاولة" : "Retry"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusColors = session
    ? getStatusColors(session.status)
    : { bg: "", text: "" };
  const hasLocation = session?.location && !!session.location.name;
  const clients = session?.clients || [];

  return (
    <SafeAreaView className="flex-1 bg-[#F9FAFB]">
      <KeyboardAwareScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        enableOnAndroid
        keyboardShouldPersistTaps="handled"
        
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ── Header ── */}
        <View className="px-4 py-4 flex-row items-center bg-white border-b border-gray-100">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text className="flex-1 text-center text-lg font-bold text-gray-900">
            {isArabic ? "تفاصيل الجلسة" : "Session Details"}
          </Text>
          <View className="w-10" />
        </View>

        {session && (
          <>
            {/* ── Session Info Card ── */}
            <View
              className="mx-4 mt-4 bg-white rounded-2xl p-5 border border-gray-100"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 4,
                elevation: 2,
              }}
            >
              {/* Program + Status */}
              <View className="flex-row items-start justify-between mb-4">
                <View className="flex-1 mr-3">
                  <Text className="text-xl font-bold text-gray-900">
                    {typeof session.program?.name === "string"
                      ? session.program.name
                      : session.program?.name
                        ? getLocalizedName(
                            session.program.name as any,
                            lang as "ar" | "en",
                          )
                        : isArabic
                          ? "جلسة تدريب"
                          : "Training Session"}
                  </Text>
                </View>
                <View className={`${statusColors.bg} px-3 py-1 rounded-full`}>
                  <Text
                    className={`text-xs font-semibold ${statusColors.text}`}
                  >
                    {t(`schedule.status.${session.status}`) || session.status}
                  </Text>
                </View>
              </View>

              {/* Info rows */}
              <View className="gap-2">
                {/* Date */}
                {session.session_date && (
                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color="#6B7280"
                    />
                    <Text className="text-sm text-gray-700">
                      {session.session_date}
                    </Text>
                  </View>
                )}

                {/* Time */}
                <View className="flex-row items-center gap-2">
                  <Ionicons name="time-outline" size={16} color="#6B7280" />
                  <Text className="text-sm text-gray-700">
                    {formatTime(session.start_time || session.startTime)} —{" "}
                    {formatTime(session.end_time || session.endTime)}
                  </Text>
                </View>

                {/* Duration */}
                {session.duration > 0 && (
                  <View className="flex-row items-center gap-2">
                    <Ionicons
                      name="hourglass-outline"
                      size={16}
                      color="#6B7280"
                    />
                    <Text className="text-sm text-gray-700">
                      {session.duration} {isArabic ? "دقيقة" : "min"}
                    </Text>
                  </View>
                )}

                {/* Session type */}
                <View className="flex-row items-center gap-2">
                  <Ionicons
                    name={
                      session.type === "indoor"
                        ? "home-outline"
                        : "sunny-outline"
                    }
                    size={16}
                    color="#6B7280"
                  />
                  <Text className="text-sm text-gray-700">
                    {session.type === "indoor"
                      ? isArabic
                        ? "داخلي"
                        : "Indoor"
                      : isArabic
                        ? "خارجي"
                        : "Outdoor"}
                  </Text>
                </View>

                {/* Compensation badge */}
                {session.isCompensation && (
                  <View className="flex-row items-center gap-2 mt-1">
                    <View className="bg-purple-100 px-2.5 py-0.5 rounded-full self-start">
                      <Text className="text-xs text-purple-800 font-medium">
                        {isArabic ? "جلسة تعويضية" : "Compensation"}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* ── Location Card ── */}
            {hasLocation && (
              <View
                className="mx-4 mt-3 bg-white rounded-2xl p-5 border border-gray-100"
                style={{
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.06,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                <View className="flex-row items-center mb-3 gap-2">
                  <Ionicons name="location" size={18} color="#1A5CFF" />
                  <Text className="text-base font-semibold text-gray-900">
                    {isArabic ? "الموقع" : "Location"}
                  </Text>
                </View>

                <Text className="text-sm font-medium text-gray-900 mb-1">
                  {session.location.name}
                </Text>
                {!!session.location.address && (
                  <Text className="text-sm text-gray-500 mb-4">
                    {session.location.address}
                  </Text>
                )}

                <TouchableOpacity
                  onPress={openMaps}
                  className="flex-row items-center justify-center bg-[#1A5CFF] rounded-xl py-3 gap-2"
                >
                  <Ionicons name="navigate-circle" size={20} color="white" />
                  <Text className="text-white font-semibold text-sm">
                    {isArabic ? "فتح في خرائط جوجل" : "Open in Google Maps"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ── Check-In / Check-Out Card ── */}
            <View
              className="mx-4 mt-3 bg-white rounded-2xl p-5 border border-gray-100"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 4,
                elevation: 2,
              }}
            >
              <View className="flex-row items-center mb-4 gap-2">
                <Ionicons name="finger-print" size={18} color="#1A5CFF" />
                <Text className="text-base font-semibold text-gray-900">
                  {isArabic ? "حضور المدرب" : "Trainer Attendance"}
                </Text>

                {/* Status badge */}
                {checkInStatus === "checked_in" && (
                  <View className="ml-auto flex-row items-center bg-green-100 px-2.5 py-1 rounded-full gap-1">
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color="#16A34A"
                    />
                    <Text className="text-xs font-medium text-green-700">
                      {isArabic ? "تم تسجيل الحضور" : "Checked In"}
                    </Text>
                  </View>
                )}
                {checkInStatus === "checked_out" && (
                  <View className="ml-auto flex-row items-center bg-gray-100 px-2.5 py-1 rounded-full gap-1">
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color="#6B7280"
                    />
                    <Text className="text-xs font-medium text-gray-600">
                      {isArabic ? "تم الانصراف" : "Checked Out"}
                    </Text>
                  </View>
                )}
              </View>

              {checkInStatus === "loading" ? (
                <View className="items-center py-3">
                  <ActivityIndicator color="#1A5CFF" />
                </View>
              ) : checkInStatus === "checked_out" ? (
                <View className="bg-gray-50 rounded-xl py-3 items-center">
                  <Text className="text-sm text-gray-500">
                    {isArabic
                      ? "تم تسجيل الحضور والانصراف"
                      : "Session attendance complete"}
                  </Text>
                </View>
              ) : checkInStatus === "checked_in" ? (
                <TouchableOpacity
                  onPress={handleCheckOut}
                  className="flex-row items-center justify-center bg-red-500 rounded-xl py-3 gap-2"
                >
                  <Ionicons name="log-out-outline" size={18} color="white" />
                  <Text className="text-white font-semibold text-sm">
                    {isArabic ? "تسجيل الانصراف" : "Check Out"}
                  </Text>
                </TouchableOpacity>
              ) : session?.status === "cancelled" ? (
                <View className="bg-gray-50 rounded-xl py-3 items-center">
                  <Text className="text-sm text-gray-500">
                    {isArabic ? "تم إلغاء الجلسة" : "Session has been cancelled"}
                  </Text>
                </View>
              ) : getCheckInExpiredMessage() ? (
                <View className="bg-gray-50 rounded-xl py-3 items-center">
                  <Text className="text-sm text-gray-500">
                    {getCheckInExpiredMessage()}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={handleCheckIn}
                  className="flex-row items-center justify-center bg-[#1A5CFF] rounded-xl py-3 gap-2"
                >
                  <Ionicons name="log-in-outline" size={18} color="white" />
                  <Text className="text-white font-semibold text-sm">
                    {isArabic ? "تسجيل الحضور" : "Check In"}
                  </Text>
                </TouchableOpacity>
              )}

              {!!checkInError && (
                <View className="flex-row items-center mt-3 bg-red-50 border border-red-200 p-3 rounded-xl gap-2">
                  <Ionicons name="alert-circle" size={16} color="#EF4444" />
                  <Text className="flex-1 text-xs text-red-600">
                    {checkInError}
                  </Text>
                </View>
              )}
            </View>

            {/* ── Attendance Checklist ── */}
            <View
              className="mx-4 mt-3 bg-white rounded-2xl p-5 border border-gray-100 mb-6"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 4,
                elevation: 2,
              }}
            >
              <View className="flex-row items-center mb-4 gap-2">
                <Ionicons name="people" size={18} color="#1A5CFF" />
                <Text className="text-base font-semibold text-gray-900">
                  {isArabic ? "حضور المتدربين" : "Trainees Attendance"}
                </Text>
                <View className="ml-auto bg-blue-50 px-2.5 py-0.5 rounded-full">
                  <Text className="text-xs text-[#1A5CFF] font-medium">
                    {clients.length}
                  </Text>
                </View>
              </View>

              {clients.length === 0 ? (
                <View className="items-center py-8">
                  <Ionicons name="people-outline" size={40} color="#9CA3AF" />
                  <Text className="text-sm text-gray-500 mt-3 text-center">
                    {isArabic
                      ? "لا يوجد متدربين مسجلين في هذه الجلسة"
                      : "No trainees are scheduled in this session"}
                  </Text>
                </View>
              ) : (
                <>
                  {clients.map((client) => (
                    <AttendanceItem
                      key={client.id}
                      client={client}
                      status={attendanceMap[client.id] || "present"}
                      lateMinutes={lateMinutesMap[client.id] || ""}
                      onChange={(status) =>
                        setAttendanceMap((prev) => ({ ...prev, [client.id]: status }))
                      }
                      onLateMinutesChange={(minutes) =>
                        setLateMinutesMap((prev) => ({ ...prev, [client.id]: minutes }))
                      }
                      isArabic={isArabic}
                      lang={lang}
                    />
                  ))}

                  {/* Error */}
                  {!!attendanceError && (
                    <View className="flex-row items-center mt-3 bg-red-50 border border-red-200 p-3 rounded-xl gap-2">
                      <Ionicons name="alert-circle" size={16} color="#EF4444" />
                      <Text className="flex-1 text-xs text-red-600">
                        {attendanceError}
                      </Text>
                    </View>
                  )}

                  {/* Submit button */}
                  <TouchableOpacity
                    onPress={handleSubmitAttendance}
                    disabled={isSubmittingAttendance || attendanceSubmitted}
                    className={`mt-4 flex-row items-center justify-center rounded-xl py-3.5 gap-2 ${
                      attendanceSubmitted
                        ? "bg-green-500"
                        : isSubmittingAttendance
                          ? "bg-gray-300"
                          : "bg-[#1A5CFF]"
                    }`}
                  >
                    {isSubmittingAttendance ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <>
                        <Ionicons
                          name={
                            attendanceSubmitted ? "checkmark-circle" : "send"
                          }
                          size={18}
                          color="white"
                        />
                        <Text className="text-white font-bold text-sm">
                          {attendanceSubmitted
                            ? isArabic
                              ? "تم إرسال الحضور"
                              : "Attendance Submitted"
                            : isArabic
                              ? "إرسال الحضور"
                              : "Submit Attendance"}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>
          </>
        )}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
