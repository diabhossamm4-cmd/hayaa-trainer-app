/**
 * Notifications Screen
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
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
  fetchNotifications,
  fetchMoreNotifications,
  markNotificationRead,
  selectNotifications,
  selectNotificationsLoading,
  selectNotificationsLoadingMore,
  selectNotificationsHasMore,
  selectNotificationsCurrentPage,
  type AppNotification,
} from "@/store/slices/notificationsSlice";

const fmtTime = (dateStr: string, locale: string) => {
  if (!dateStr) return "";
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (locale === "ar") {
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    return `منذ ${diffDays} يوم`;
  }
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
};

const getIcon = (notification: AppNotification): keyof typeof Ionicons.glyphMap => {
  const title = (notification.title || "").toLowerCase();
  if (title.includes("session") || title.includes("جلسة")) return "time-outline";
  if (title.includes("change") || title.includes("request") || title.includes("طلب")) return "swap-horizontal-outline";
  if (title.includes("message") || title.includes("رسالة")) return "chatbubble-outline";
  if (title.includes("performance") || title.includes("report") || title.includes("أداء")) return "stats-chart-outline";
  if (title.includes("cancel") || title.includes("إلغاء")) return "close-circle-outline";
  if (title.includes("payment") || title.includes("دفع")) return "card-outline";
  return "notifications-outline";
};

export default function NotificationsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();

  const notifications = useAppSelector(selectNotifications);
  const isLoading = useAppSelector(selectNotificationsLoading);
  const isLoadingMore = useAppSelector(selectNotificationsLoadingMore);
  const hasMore = useAppSelector(selectNotificationsHasMore);
  const currentPage = useAppSelector(selectNotificationsCurrentPage);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchNotifications());
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore) {
      dispatch(fetchMoreNotifications(currentPage + 1));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center px-6 py-4 border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="black" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-900 flex-1">
          {t("notifications.title")}
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#2563EB"]}
            tintColor="#2563EB"
          />
        }
      >
        {isLoading && notifications.length === 0 ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : notifications.length === 0 ? (
          <View className="items-center justify-center py-20">
            <Ionicons name="notifications-off-outline" size={64} color="#D1D5DB" />
            <Text className="text-gray-400 text-base mt-4">
              {t("notifications.empty")}
            </Text>
          </View>
        ) : (
          <View className="px-6 mt-4">
            {notifications.map((notification) => {
              const isRead = !!notification.read_at;
              const icon = getIcon(notification);
              return (
                <TouchableOpacity
                  key={notification.id}
                  activeOpacity={isRead ? 1 : 0.7}
                  onPress={() => {
                    if (!isRead) dispatch(markNotificationRead(notification.id));
                  }}
                  className={`flex-row items-start p-4 mb-3 rounded-2xl ${
                    isRead ? "bg-gray-50" : "bg-blue-50"
                  }`}
                >
                  <View
                    className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${
                      isRead ? "bg-gray-200" : "bg-blue-100"
                    }`}
                  >
                    <Ionicons
                      name={icon}
                      size={20}
                      color={isRead ? "#6B7280" : "#2563EB"}
                    />
                  </View>

                  <View className="flex-1">
                    {!!notification.title && (
                      <Text
                        className={`text-xs font-bold mb-0.5 ${
                          isRead ? "text-gray-400" : "text-blue-600"
                        }`}
                      >
                        {notification.title}
                      </Text>
                    )}
                    <Text
                      className={`text-sm ${
                        isRead ? "text-gray-600" : "text-gray-900 font-semibold"
                      }`}
                    >
                      {notification.body}
                    </Text>
                    <Text className="text-xs text-gray-400 mt-1">
                      {fmtTime(notification.created_at, i18n.language)}
                    </Text>
                  </View>

                  {!isRead && (
                    <View className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1" />
                  )}
                </TouchableOpacity>
              );
            })}

            {hasMore && (
              <TouchableOpacity
                onPress={handleLoadMore}
                disabled={isLoadingMore}
                className="items-center py-4"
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
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
