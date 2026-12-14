/**
 * My Classes Screen
 * Shows trainer's classes/sessions history
 */

import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppSelector } from "@/store/hooks";
import { selectSessions } from "@/store/slices/sessionsSlice";
import { getLocalizedName } from "@/store/types";

export default function MyClassesScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const sessions = useAppSelector(selectSessions);

  // Group sessions by status
  const upcomingSessions = sessions.filter((s) => s.status === "scheduled");
  const completedSessions = sessions.filter((s) => s.status === "completed");

  // Format time
  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString(
      i18n.language === "ar" ? "ar-EG" : "en-US",
      {
        hour: "2-digit",
        minute: "2-digit",
      },
    );
  };

  // Format date
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(
      i18n.language === "ar" ? "ar-EG" : "en-US",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      },
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="px-6 py-4 border-b border-gray-200">
          <TouchableOpacity onPress={() => router.back()} className="mb-2">
            <Text className="text-blue-600 text-base">
              ← {t("common.back")}
            </Text>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">
            {t("profile.myClasses")}
          </Text>
        </View>

        {/* Stats */}
        <View className="flex-row px-6 py-6 gap-4">
          <View className="flex-1 bg-blue-50 rounded-xl p-4 items-center">
            <Text className="text-3xl font-bold text-blue-600">
              {upcomingSessions.length}
            </Text>
            <Text className="text-sm text-blue-900 mt-1">
              {t("dashboard.upcomingSessions")}
            </Text>
          </View>
          <View className="flex-1 bg-green-50 rounded-xl p-4 items-center">
            <Text className="text-3xl font-bold text-green-600">
              {completedSessions.length}
            </Text>
            <Text className="text-sm text-green-900 mt-1">
              {t("profile.stats.completedSessions")}
            </Text>
          </View>
        </View>

        {/* Upcoming Sessions */}
        <View className="px-6 pb-4">
          <Text className="text-lg font-bold text-gray-900 mb-4">
            {t("dashboard.upcomingSessions")}
          </Text>

          {upcomingSessions.length === 0 ? (
            <View className="bg-gray-50 rounded-xl p-6 items-center">
              <Text className="text-gray-500">{t("schedule.noSessions")}</Text>
            </View>
          ) : (
            upcomingSessions.slice(0, 5).map((session) => (
              <TouchableOpacity
                key={session.id}
                className="bg-white border border-gray-200 rounded-xl p-4 mb-3"
                onPress={() => router.push(`/session/${session.id}` as any)}
              >
                <View className="flex-row justify-between items-start mb-2">
                  <Text className="text-base font-bold text-gray-900 flex-1">
                    {typeof session.program.name === "string"
                      ? session.program.name
                      : getLocalizedName(
                          session.program.name,
                          i18n.language as "ar" | "en",
                        )}
                  </Text>
                  <View className="bg-blue-100 px-3 py-1 rounded-full">
                    <Text className="text-xs font-medium text-blue-800">
                      {t(`schedule.status.${session.status}`)}
                    </Text>
                  </View>
                </View>
                <Text className="text-sm text-gray-600 mb-1">
                  📅 {formatDate(session.startTime)}
                </Text>
                <Text className="text-sm text-gray-600">
                  🕐 {formatTime(session.startTime)} -{" "}
                  {formatTime(session.endTime)}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Completed Sessions */}
        <View className="px-6 pb-8">
          <Text className="text-lg font-bold text-gray-900 mb-4">
            {t("profile.stats.completedSessions")}
          </Text>

          {completedSessions.length === 0 ? (
            <View className="bg-gray-50 rounded-xl p-6 items-center">
              <Text className="text-gray-500">{t("schedule.noSessions")}</Text>
            </View>
          ) : (
            completedSessions.slice(0, 5).map((session) => (
              <TouchableOpacity
                key={session.id}
                className="bg-white border border-gray-200 rounded-xl p-4 mb-3"
                onPress={() => router.push(`/session/${session.id}` as any)}
              >
                <View className="flex-row justify-between items-start mb-2">
                  <Text className="text-base font-bold text-gray-900 flex-1">
                    {typeof session.program.name === "string"
                      ? session.program.name
                      : getLocalizedName(
                          session.program.name,
                          i18n.language as "ar" | "en",
                        )}
                  </Text>
                  <View className="bg-green-100 px-3 py-1 rounded-full">
                    <Text className="text-xs font-medium text-green-800">
                      {t(`schedule.status.${session.status}`)}
                    </Text>
                  </View>
                </View>
                <Text className="text-sm text-gray-600 mb-1">
                  📅 {formatDate(session.startTime)}
                </Text>
                <Text className="text-sm text-gray-600">
                  🕐 {formatTime(session.startTime)} -{" "}
                  {formatTime(session.endTime)}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
