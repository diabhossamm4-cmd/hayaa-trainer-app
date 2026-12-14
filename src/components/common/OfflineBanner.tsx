/**
 * Offline Banner Component
 * Shows when device is offline with pending sync status
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useNetworkStatus } from "../../hooks/useNetworkStatus";

interface OfflineBannerProps {
  className?: string;
}

export function OfflineBanner({ className }: OfflineBannerProps) {
  const { t } = useTranslation();
  const { isOnline, pendingRequests, isSyncing, syncNow } = useNetworkStatus();

  if (isOnline && pendingRequests === 0) {
    return null;
  }

  return (
    <View
      className={`px-4 py-2 ${
        isOnline ? "bg-yellow-500" : "bg-red-500"
      } ${className}`}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <Ionicons
            name={isOnline ? "cloud-upload-outline" : "cloud-offline-outline"}
            size={20}
            color="white"
          />
          <Text className="text-white text-sm ml-2 flex-1">
            {!isOnline
              ? t("common.offline", "أنت غير متصل بالإنترنت")
              : pendingRequests > 0
                ? t("common.pendingSync", {
                    count: pendingRequests,
                    defaultValue: `${pendingRequests} طلب قيد المزامنة`,
                  })
                : ""}
          </Text>
        </View>

        {isOnline && pendingRequests > 0 && (
          <TouchableOpacity
            onPress={syncNow}
            disabled={isSyncing}
            className="bg-white/20 px-3 py-1 rounded-full flex-row items-center"
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="sync-outline" size={16} color="white" />
                <Text className="text-white text-xs ml-1">
                  {t("common.syncNow", "مزامنة")}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default OfflineBanner;
