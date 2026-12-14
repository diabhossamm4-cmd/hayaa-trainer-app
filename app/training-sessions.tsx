/**
 * Training Sessions Screen — matches Figma design (Arabic + English)
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchSessions,
  fetchMoreSessions,
  selectSessions,
  selectSessionsLoading,
  selectSessionsLoadingMore,
  selectSessionsHasMore,
  selectSessionsCurrentPage,
} from "@/store/slices/sessionsSlice";
import { Session, type LocalizedString } from "@/store/types";

/* ─── helpers ─────────────────────────────────────────────── */

const resolveStr = (
  val: string | LocalizedString | undefined,
  locale: string,
): string => {
  if (!val) return "";
  if (typeof val === "string") return val;
  return val[locale as "ar" | "en"] || val.ar || val.en || "";
};

const getBadgeStyle = (type: string) => {
  if (type === "outdoor") {
    return {
      bgClass: "bg-[#E8F5E9]",
      textClass: "text-[#2E7D32]",
      key: "outdoor" as const,
    };
  }
  return {
    bgClass: "bg-[#E3F2FD]",
    textClass: "text-[#1565C0]",
    key: "indoor" as const,
  };
};

const fmtDate = (sessionDate: string, locale: string) => {
  if (!sessionDate) return "";
  return new Date(sessionDate + "T00:00:00").toLocaleDateString(
    locale === "ar" ? "ar-EG" : "en-US",
    { weekday: "long", month: "short", day: "numeric" },
  );
};

const fmtTime = (startTime: string, locale: string) => {
  if (!startTime) return "";
  const [h, m] = startTime.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return "";
  if (locale === "ar") {
    const ampm = h >= 12 ? "م" : "ص";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
  }
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
};

const fmtTotalTime = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

/* ─── SessionCard ──────────────────────────────────────────── */

function SessionCard({
  session,
  locale,
  t,
  onPress,
}: {
  session: Session;
  locale: string;
  t: (key: string) => string;
  onPress?: () => void;
}) {
  const raw = session as any;
  const name = raw.program?.title || resolveStr(session.program?.name, locale) || (locale === "ar" ? "جلسة تدريب" : "Training Session");
  const description = raw.program?.description || resolveStr(session.program?.description, locale) || "";
  const facilityType = raw.facility?.type || session.facilityType || "indoor";
  const badgeStyle = getBadgeStyle(facilityType);
  const badgeLabel = t(`trainingSessions.${badgeStyle.key}`);
  const sessionDate: string = raw.session_date || "";
  const startTime: string = raw.start_time || "";
  const objectives = session.program?.objectives ?? [];
  const duration = session.duration || session.program?.duration || 0;

  const status: string = raw.status || "";
  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    scheduled:  { bg: "bg-[#EBF5FB]", text: "text-[#1A6FA8]", label: locale === "ar" ? "مجدولة" : "Scheduled" },
    completed:  { bg: "bg-[#E9F7EF]", text: "text-[#1D7A45]", label: locale === "ar" ? "مكتملة" : "Completed" },
    cancelled:  { bg: "bg-[#FDEDEC]", text: "text-[#C0392B]", label: locale === "ar" ? "ملغية" : "Cancelled" },
    rescheduled:{ bg: "bg-[#FEF9E7]", text: "text-[#B7950B]", label: locale === "ar" ? "معاد جدولتها" : "Rescheduled" },
  };
  const statusStyle = statusConfig[status] ?? { bg: "bg-[#F2F3F4]", text: "text-[#717D7E]", label: status };

  const facilityName = resolveStr(raw.facility?.name, locale);
  const facilityAddress = resolveStr(raw.facility?.address, locale);

  const clients: { first_name: string; last_name: string }[] = raw.clients ?? [];
  const clientNames = clients.map((c) => `${c.first_name} ${c.last_name}`).join(", ");

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.75 : 1}
      onPress={onPress}
      className="flex-row bg-white rounded-xl border border-[#E8ECF0] mb-3 overflow-hidden"
    >
      {/* left blue accent bar (auto-mirrors to right in RTL) */}
      <View className="w-1 bg-[#2563EB]" />

      <View className="flex-1 px-3.5 py-3">
        {/* ── name + badge ── */}
        <View className="flex-row items-center mb-[7px]">
          {/* ≡ menu icon */}
          <View className="mr-2 justify-center gap-[3px]">
            <View className="w-[13px] h-[2px] bg-[#A0AEC0] rounded-sm" />
            <View className="w-[13px] h-[2px] bg-[#A0AEC0] rounded-sm" />
            <View className="w-[13px] h-[2px] bg-[#A0AEC0] rounded-sm" />
          </View>

          <Text className="flex-1 text-sm font-bold text-[#1A202C]">
            {name}
          </Text>

          <View className={`${badgeStyle.bgClass} rounded-full px-3 py-1 ml-2`}>
            <Text className={`text-[11px] font-semibold ${badgeStyle.textClass}`}>
              {badgeLabel}
            </Text>
          </View>
        </View>
         {/* ── description ── */}
        {!!description && (
          <Text className="text-[11px] text-[#718096] mb-2 leading-4">
            {description}
          </Text>
        )}

       

        {/* ── date & time ── */}
        {!!sessionDate && (
          <View className="flex-row items-center mb-[5px]">
            <Ionicons name="calendar-outline" size={12} color="#718096" />
            <Text className="text-[11px] text-[#718096] ml-1">
              {fmtDate(sessionDate, locale)}
            </Text>
            <Text className="text-[11px] text-[#A0AEC0] mx-1.5">—</Text>
            <Text className="text-[11px] text-[#718096]">
              {fmtTime(startTime, locale)}
            </Text>
          </View>
        )}

       

        {/* ── facility ── */}
        {!!facilityName && (
          <View className="flex-row items-start mb-[4px]">
            <Ionicons name="location-outline" size={12} color="#718096" style={{ marginTop: 1 }} />
            <Text className="text-[11px] text-[#718096] ml-1 flex-1">
              {facilityName}{facilityAddress ? `  •  ${facilityAddress}` : ""}
            </Text>
          </View>
        )}

        {/* ── clients ── */}
        {!!clientNames && (
          <View className="flex-row items-center mb-[5px]">
            <Ionicons name="person-outline" size={12} color="#718096" />
            <Text className="text-[11px] text-[#718096] ml-1 flex-1">
              {clientNames}
            </Text>
          </View>
        )}

        {/* ── distance + duration ── */}
        <View
          className={`flex-row items-center ${objectives.length > 0 ? "mb-2.5" : ""}`}
        >
          {/* <Ionicons name="pencil-outline" size={12} color="#718096" /> */}
          {/* <Text className="text-[11px] text-[#2D3748] ml-1 mr-4 font-medium">
            {duration > 0
              ? `${duration} ${t("trainingSessions.distanceUnit")}`
              : "—"}
          </Text> */}
          <Ionicons name="time-outline" size={12} color="#718096" />
          <Text className="text-[11px] text-[#2D3748] ml-1 font-medium">
            {duration > 0 ? `${duration} ${t("trainingSessions.min")}` : "—"}
          </Text>
           {/* ── status ── */}
        <View className={`self-start rounded-full px-2.5 py-0.5 ml-[6px] ${statusStyle.bg}`}>
          <Text className={`text-[10px] font-semibold ${statusStyle.text}`}>
            {statusStyle.label}
          </Text>
        </View>
        </View>


        {/* ── workout sets ── */}
        {objectives.length > 0 && (
          <View>
            <Text className="text-[10px] font-bold text-[#2563EB] tracking-widest uppercase mb-1.5">
              {t("trainingSessions.workoutSets")}
            </Text>
            {objectives.map((obj, i) => (
              <View key={i} className="flex-row items-start mb-1">
                <View className="w-1.5 h-1.5 rounded-full border border-[#A0AEC0] mt-1 mr-2" />
                <Text className="text-[11px] text-[#4A5568] flex-1 leading-[17px]">
                  {obj}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

/* ─── Screen ───────────────────────────────────────────────── */

export default function TrainingSessionsScreen() {
  const { i18n, t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const sessions = useAppSelector(selectSessions);
  const isLoading = useAppSelector(selectSessionsLoading);
  const isLoadingMore = useAppSelector(selectSessionsLoadingMore);
  const hasMore = useAppSelector(selectSessionsHasMore);
  const currentPage = useAppSelector(selectSessionsCurrentPage);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchSessions());
  }, [dispatch]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchSessions());
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore) {
      dispatch(fetchMoreSessions(currentPage + 1));
    }
  };

  const sortedSessions = [...sessions].sort((a, b) => {
    const ra = a as any;
    const rb = b as any;
    const dateA = new Date(`${ra.session_date || ""}T${ra.start_time || "00:00:00"}`).getTime();
    const dateB = new Date(`${rb.session_date || ""}T${rb.start_time || "00:00:00"}`).getTime();
    return dateA - dateB;
  });

  return (
    <SafeAreaView className="flex-1 bg-[#2563EB]" edges={["top"]}>
      {/* ── White body ── */}
      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{}}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={["#2563EB"]} tintColor="#2563EB" />
        }
      >
        {/* ── Blue header ── */}
        <View className="bg-[#2563EB] px-4   py-4">
          {/* back button */}
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.8}
            className="w-8 h-8 rounded-full bg-white/20 items-center justify-center mb-3"
          >
            <Ionicons name="chevron-back" size={19} color="#FFFFFF" />
          </TouchableOpacity>

          {/* title row */}
          <View className="flex-row items-center mb-1">
            <Ionicons
              name="calendar-outline"
              size={19}
              color="#FFFFFF"
              style={{ marginRight: 8 }}
            />
            <Text className="text-[19px] font-extrabold text-white tracking-wide">
              {t("trainingSessions.title")}
            </Text>
          </View>

          {/* subtitle */}
          <Text className="text-[12px] text-white/70 ml-7 mb-[18px]">
            {t("trainingSessions.subtitle")}
          </Text>

          {/* dark stats cards — two separate cards */}
          {/* <View className="flex-row gap-6">
            <View className="flex-1 bg-[#1F2937] rounded-xl px-4 py-3">
              <Text className="text-[10px] text-white/50 mb-1">
                {t("trainingSessions.totalDistance")}
              </Text>
              <Text className="text-[17px] font-bold text-white">
                {sessions.length > 0
                  ? `${(totalMins / 10).toFixed(1)} ${t("trainingSessions.km")}`
                  : "—"}
              </Text>
            </View>

            <View className="flex-1 bg-[#1F2937] rounded-xl px-4 py-3">
              <Text className="text-[10px] text-white/50 mb-1">
                {t("trainingSessions.totalTime")}
              </Text>
              <Text className="text-[17px] font-bold text-white">
                {totalMins > 0 ? fmtTotalTime(totalMins) : "—"}
              </Text>
            </View>
          </View> */}
        </View>

        {/* session count row */}
        <View className="flex-row items-center px-4 my-4">
          <Ionicons
            name="trending-up-outline"
            size={16}
            color="#2563EB"
            style={{ marginRight: 6 }}
          />
          <Text className="text-sm font-bold text-[#1A202C]">
            {/* {sessions.length}  */}+
              {t("trainingSessions.sessions")}
          </Text>
        </View>

        {/* session list */}
        {isLoading && sortedSessions.length === 0 ? (
          <View className="items-center pt-16">
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          <View className="px-4">
            {sortedSessions.length === 0 ? (
              <Text className="text-center text-sm text-[#718096] py-6">
                {t("trainingSessions.noSessions")}
              </Text>
            ) : (
              <>
                {sortedSessions.map((s: Session) => (
                  <SessionCard
                    key={s.id}
                    session={s}
                    locale={i18n.language}
                    t={t}
                    onPress={() => router.push(`/session/${s.id}`)}
                  />
                ))}
                {hasMore && (
                  <TouchableOpacity
                    onPress={handleLoadMore}
                    disabled={isLoadingMore}
                    className="items-center rounded-full  bg-[#a8cbffc4] mx-12 py-4 mb-4"
                  >
                    {isLoadingMore ? (
                      <ActivityIndicator color="#2563EB" />
                    ) : (
                      <Text className="text-[#2563EB] font-semibold text-sm">
                        {i18n.language === "ar" ? "تحميل المزيد" : "Load More"}
                      </Text>
                    )}
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
