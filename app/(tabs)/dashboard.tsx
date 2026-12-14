/**
 * Trainer Dashboard - Today's Schedule View
 * Shows today's sessions with CHECK IN functionality
 */

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectUser } from "@/store/slices/authSlice";
import {
  fetchNotifications,
  selectUnreadCount,
} from "@/store/slices/notificationsSlice";
import {
  fetchTodaySessions,
  fetchUpcomingSessions,
  selectSessionsLoading,
  selectTodaySessions,
  selectUpcomingSessions,
} from "@/store/slices/sessionsSlice";
import { Session, getLocalizedName, type LocalizedString } from "@/store/types";
import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Safely resolve a string or LocalizedString to a plain string */
const resolveStr = (
  val: string | LocalizedString | undefined,
  locale: string,
): string => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return val[locale as "ar" | "en"] || val.ar || val.en || "";
};

export default function DashboardScreen() {
  const { i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();

  const [refreshing, setRefreshing] = useState(false);

  // Selectors
  const user = useAppSelector(selectUser);
  const todaySessions = useAppSelector(selectTodaySessions);
  const upcomingSessions = useAppSelector(selectUpcomingSessions);
  const isLoading = useAppSelector(selectSessionsLoading);
  const unreadCount = useAppSelector(selectUnreadCount);

  useEffect(() => {
    dispatch(fetchTodaySessions());
    dispatch(fetchUpcomingSessions());
    dispatch(fetchNotifications());
  }, [dispatch]);

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchTodaySessions({ forceRefresh: true }));
    await dispatch(fetchUpcomingSessions({ forceRefresh: true }));
    setRefreshing(false);
  };

  const isArabic = i18n.language === "ar";

  const getDynamicGreeting = () => {
    const hour = new Date().getHours();
    if (isArabic) {
      if (hour < 12) return " صباح الخير";
      if (hour < 17) return " مساء الخير";
      return " مساء النور";
    }
    if (hour < 12) return " Good Morning";
    if (hour < 17) return " Good Afternoon";
    return " Good Evening";
  };

  const formatHeaderDate = () => {
    return new Date().toLocaleDateString(isArabic ? "ar-EG" : "en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  };

  const buildSessionDate = (session: Session): { start: Date; end: Date } => {
    const dateStr =
      session.session_date || session.scheduledAt?.split("T")[0] || "";
    const startStr = session.start_time || session.startTime || "";
    const endStr = session.end_time || session.endTime || "";
    const start =
      dateStr && startStr
        ? new Date(`${dateStr}T${startStr}`)
        : new Date(session.startTime);
    const end =
      dateStr && endStr
        ? new Date(`${dateStr}T${endStr}`)
        : new Date(session.endTime);
    return { start, end };
  };

  const formatSessionDateTime = (session: Session) => {
    const { start, end } = buildSessionDate(session);
    const locale = isArabic ? "ar-EG" : "en-US";

    const dateStr = start.toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const startTime = start.toLocaleTimeString(locale, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    const endTime = end.toLocaleTimeString(locale, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    const startNoMeridiem = startTime.replace(/\s?(AM|PM|ص|م)$/i, "");
    return `${dateStr} | ${startNoMeridiem}-${endTime}`;
  };

  const timeUntilLabel = (session: Session) => {
    const now = new Date();
    const start = buildSessionDate(session).start;
    const diffMs = start.getTime() - now.getTime();
    if (diffMs <= 0) return isArabic ? "الآن" : "Now";

    const diffMin = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMin / 60);

    if (isArabic) {
      return diffHours >= 1
        ? `(بعد ${diffHours} ساعة)`
        : `(بعد ${diffMin} دقيقة)`;
    }
    return diffHours >= 1 ? `(In ${diffHours} Hours)` : `(In ${diffMin} Min)`;
  };

  const handleCheckIn = async (sessionId: string) => {
    Alert.alert("Check In", "Processing...");
    // TODO: Integrate with attendance API endpoint
  };

  const handleAddNotes = (sessionId: string) => {
    router.push(`/session/${sessionId}` as any);
  };

  const SessionCard = ({
    session,
    isInProgress = false,
  }: {
    session: Session;
    isInProgress?: boolean;
  }) => {
    const primaryClient = session.clients?.[0];
    const clientName = primaryClient
      ? resolveStr(primaryClient.name, i18n.language)
      : "";

    const locationName =
      resolveStr(session.location?.name, i18n.language) || "";

    const sessionType =
      session.clients?.length > 1
        ? isArabic
          ? "جلسة جماعية"
          : "Group Session"
        : isArabic
          ? "جلسة خاصة"
          : "Private Session";

    return (
      <View className="mb-4 rounded-2xl bg-white shadow-md shadow-black/10">
        <View className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          {/* Blue left accent */}
          <View className="absolute left-0 top-0 bottom-0 w-1 bg-[#2563EB]" />

          <View className="px-4 py-3">
            {/* Status Badge */}
            <View className="mb-2.5 flex-row items-center">
              <View
                className={`flex-row items-center rounded-full px-2.5 py-1 ${
                  isInProgress ? "bg-[#FDECC8]" : "bg-[#B7E58A]"
                }`}
              >
                <View
                  className={`mr-1.5 h-2.5 w-2.5 rounded-full ${
                    isInProgress ? "bg-[#E99A00]" : "bg-[#44C12F]"
                  }`}
                />
                <Text className="text-[11px] font-medium text-[#4B5563]">
                  {isInProgress
                    ? isArabic
                      ? "جارية"
                      : "IN PROGRESS"
                    : isArabic
                      ? "قادمة"
                      : "UPCOMING"}
                </Text>
              </View>
            </View>

            {/* Date & Time */}
            <Text className="mb-1 text-[12px] text-[#2563EB]">
              {formatSessionDateTime(session)} {timeUntilLabel(session)}
            </Text>

            {/* Session Type */}
            <Text className="mb-1.5 text-[16px] font-semibold text-[#1F2937]">
              {sessionType}
            </Text>

            {/* Client */}
            {clientName && (
              <Text className="mb-0.5 text-[12px] text-[#2563EB]">
                <Text className="text-[#4B5563]">
                  {isArabic ? "العميل: " : "Client: "}
                </Text>
                {clientName}
              </Text>
            )}

            {/* Location */}
            {locationName && (
              <Text className="mb-3 text-[12px] text-[#2563EB]">
                <Text className="text-[#4B5563]">
                  {isArabic ? "الموقع: " : "Location: "}
                </Text>
                {locationName}
              </Text>
            )}

            {/* Buttons */}
            {isInProgress ? (
              <View className="flex-row gap-3">
                <TouchableOpacity
                  onPress={() => handleCheckIn(String(session.id))}
                  className="flex-1 items-center rounded-lg bg-[#2563EB] py-2.5"
                  activeOpacity={0.85}
                >
                  <Text className="text-sm font-medium text-white">
                    {isArabic ? "تسجيل الحضور" : "CHECK IN"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleAddNotes(String(session.id))}
                  className="flex-1 items-center rounded-lg border border-gray-400 bg-white py-2.5"
                  activeOpacity={0.85}
                >
                  <Text className="text-sm font-medium text-[#4B5563]">
                    {isArabic ? "إضافة ملاحظات" : "ADD NOTES"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => router.push(`/session/${session.id}` as any)}
                className="items-center rounded-lg bg-[#2563EB] py-2.5"
                activeOpacity={0.85}
              >
                <Text className="text-sm font-medium text-white">
                  {isArabic ? "تسجيل الحضور" : "CHECK IN"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  const UpcomingSessionRow = ({
    title,
    info,
  }: {
    title: string;
    info: string;
  }) => (
    <View className="mb-3 flex-row items-center justify-between rounded-xl border border-gray-400 bg-white px-3 py-3">
      <Text className="text-sm text-[#3F3F46]">{title}</Text>
      <Text className="text-sm font-medium text-[#2563EB]">{info}</Text>
    </View>
  );

  const scheduledSessions = useMemo(() => {
    return todaySessions.filter((s: any) => s.status === "scheduled");
  }, [todaySessions]);

  const inProgressSessions = useMemo(() => {
    return todaySessions.filter((s: any) => s.status === "in_progress");
  }, [todaySessions]);

  const firstName = user?.name
    ? getLocalizedName(user.name, i18n.language as "ar" | "en").split(" ")[0]
    : "";

  if (isLoading && !refreshing) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: tabBarHeight + 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View className="px-4 pt-2 pb-2 mb-2 flex-row items-center justify-between bg-white border-b border-[#F3F4F6]">
          <View className="flex-row items-center flex-1">
            <Image
              source={require("../../assets/images/h.png")}
              resizeMode="contain"
              className="w-[88px] h-[50px] ml-3 mr-2"
            />
            <View>
              <Text className="text-[13px] font-medium text-[#1F2937]">
                {getDynamicGreeting()}
                {isArabic ? "👋" : "👋"} {firstName} !
              </Text>
              <Text
                className={`text-[11px] ml-1 mr-1 text-[#2054aeda] ${isArabic ? "text-left" : "text-left"}`}
              >
                {formatHeaderDate()}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            className="w-[34px] h-[34px] items-center justify-center rounded-full bg-[#283f6d24]"
            onPress={() => router.push("/notifications" as any)}
          >
            <Ionicons name="notifications-outline" size={24} color="#000" />
            {unreadCount > 0 && (
              <View className="absolute top-0 right-0 bg-blue-600 rounded-full min-w-[16px] h-[16px] items-center justify-center px-[3px]">
                <Text className="text-white text-[9px] font-bold">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Today's Schedule Header */}
        <View className="mt-3 flex-row items-center justify-between px-4">
          <Text className="text-[18px] font-bold text-[#1F2937]">
            {isArabic ? "جدول اليوم" : "Today's Schedule"}
          </Text>

          <TouchableOpacity
            onPress={() => router.push("/training-sessions" as any)}
            className="flex-row items-center"
            activeOpacity={0.8}
          >
            <Text className="mr-1 text-[11px] text-[#2563EB]">
              {isArabic ? "عرض الجدول كاملاً" : "View Full Schedule"}
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#2563EB" />
          </TouchableOpacity>
        </View>

        {/* Sessions */}
        <View className="mt-3 px-4">
          {scheduledSessions.length === 0 && inProgressSessions.length === 0 ? (
            <View className="items-center rounded-2xl bg-gray-50 p-8">
              <Ionicons name="calendar-outline" size={42} color="#9CA3AF" />
              <Text className="mt-3 text-center text-sm text-gray-500">
                {isArabic
                  ? "لا توجد جلسات مجدولة اليوم"
                  : "No sessions scheduled for today"}
              </Text>
            </View>
          ) : (
            <>
              {scheduledSessions.map((session: any) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  isInProgress={false}
                />
              ))}

              {inProgressSessions.map((session: any) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  isInProgress={true}
                />
              ))}
            </>
          )}
        </View>

        {/* Upcoming Sessions */}
        <View className="mt-2 px-4">
          <Text className="mb-3 text-[18px] font-bold text-[#1F2937]">
            {isArabic ? "الجلسات القادمة" : "Upcoming Sessions"}
          </Text>

          {upcomingSessions && upcomingSessions.length > 0 ? (
            upcomingSessions.slice(0, 3).map((session: any, index: number) => {
              const clientName = session.clients?.[0]
                ? resolveStr(session.clients[0].name, i18n.language)
                : "";

              const sessionType =
                session.clients?.length > 1
                  ? isArabic
                    ? "مجموعة مبتدئين"
                    : "Beginner Group"
                  : isArabic
                    ? "خاصة"
                    : "Private";

              const dateStr =
                session.session_date ||
                session.scheduledAt?.split("T")[0] ||
                "";
              const startStr = session.start_time || session.startTime || "";
              const sessionDate =
                dateStr && startStr
                  ? new Date(`${dateStr}T${startStr}`)
                  : new Date(session.startTime);

              const isToday =
                sessionDate.toDateString() === new Date().toDateString();
              const isTomorrow =
                sessionDate.toDateString() ===
                new Date(Date.now() + 86400000).toDateString();

              let dateLabel = sessionDate.toLocaleDateString(
                isArabic ? "ar-EG" : "en-US",
                { weekday: "short" },
              );
              if (isToday) dateLabel = isArabic ? "اليوم" : "Today";
              if (isTomorrow) dateLabel = isArabic ? "غداً" : "Tomorrow";

              const timeLabel = sessionDate.toLocaleTimeString(
                isArabic ? "ar-EG" : "en-US",
                {
                  hour: "numeric",
                  minute: "2-digit",
                  hour12: true,
                },
              );

              const title = `${sessionType} - ${dateLabel} ${timeLabel}`;
              const info =
                session.clients?.length > 1
                  ? isArabic
                    ? `${session.clients.length} أماكن متبقية`
                    : `${session.clients.length} Spots Left`
                  : clientName || "";

              return (
                <UpcomingSessionRow
                  key={session.id || index}
                  title={title}
                  info={info}
                />
              );
            })
          ) : (
            <View className="items-center rounded-2xl bg-gray-50 p-6">
              <Text className="text-center text-sm text-gray-500">
                {isArabic ? "لا توجد جلسات قادمة" : "No upcoming sessions"}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
