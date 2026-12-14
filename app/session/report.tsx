/**
 * Session Report Screen
 * Form to submit session report after completion
 */

import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
    selectSessionById,
    updateSessionStatus,
} from "@/store/slices/sessionsSlice";
import { getLocalizedName } from "@/store/types";

export default function SessionReportScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const dispatch = useAppDispatch();
  const { pickImage, isUploading } = useMediaUpload();

  // Get session
  const session = useAppSelector((state) =>
    selectSessionById(state, sessionId || ""),
  );

  // Form state
  const [notes, setNotes] = useState("");
  const [achievements, setAchievements] = useState("");
  const [performance, setPerformance] = useState<number>(5);
  const [mediaUris, setMediaUris] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle add photo
  const handleAddPhoto = async () => {
    const result = await pickImage();
    if (result.success && result.uri) {
      setMediaUris([...mediaUris, result.uri]);
    }
  };

  // Handle remove media
  const handleRemoveMedia = (index: number) => {
    setMediaUris(mediaUris.filter((_, i) => i !== index));
  };

  // Handle submit report
  const handleSubmit = async () => {
    // Validation
    if (!notes.trim()) {
      Alert.alert(t("common.error"), t("validation.required"));
      return;
    }

    setIsSubmitting(true);

    try {
      // Create report data
      const reportData = {
        sessionId: sessionId || "",
        notes: notes.trim(),
        achievements: achievements.trim(),
        performance,
        media: mediaUris,
        completedAt: new Date().toISOString(),
      };

      // In real app, submit to API
      // await sessionsService.submitReport(reportData);

      // Update session status to completed
      await dispatch(
        updateSessionStatus({
          sessionId: sessionId || "",
          status: "completed",
        }),
      );

      Alert.alert(t("common.success"), t("session.report.reportSubmitted"), [
        {
          text: t("common.done"),
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      Alert.alert(t("common.error"), error.message || t("errors.unknown"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (!session) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white px-6 py-4 border-b border-gray-200">
        <TouchableOpacity onPress={() => router.back()} className="mb-2">
          <Text className="text-blue-600 text-base">← {t("common.back")}</Text>
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-gray-900">
          {t("session.report.title")}
        </Text>
        <Text className="text-sm text-gray-600 mt-1">
          {typeof session.program.name === "string"
            ? session.program.name
            : getLocalizedName(
                session.program.name,
                i18n.language as "ar" | "en",
              )}
        </Text>
      </View>

      <ScrollView className="flex-1">
        {/* Notes */}
        <View className="bg-white mx-6 mt-4 rounded-lg p-6 border border-gray-200">
          <Text className="text-sm font-bold text-gray-700 mb-2">
            {t("session.report.notes")} <Text className="text-red-600">*</Text>
          </Text>
          <Text className="text-xs text-gray-500 mb-3">
            {t("session.report.notesDescription")}
          </Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900 min-h-[120px]"
            placeholder={t("session.report.notesPlaceholder")}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Achievements */}
        <View className="bg-white mx-6 mt-4 rounded-lg p-6 border border-gray-200">
          <Text className="text-sm font-bold text-gray-700 mb-2">
            {t("session.report.achievements")}
          </Text>
          <Text className="text-xs text-gray-500 mb-3">
            {t("session.report.achievementsDescription")}
          </Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900 min-h-[100px]"
            placeholder={t("session.report.achievementsPlaceholder")}
            value={achievements}
            onChangeText={setAchievements}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Performance Rating */}
        <View className="bg-white mx-6 mt-4 rounded-lg p-6 border border-gray-200">
          <Text className="text-sm font-bold text-gray-700 mb-2">
            {t("session.report.performance")}
          </Text>
          <Text className="text-xs text-gray-500 mb-3">
            {t("session.report.performanceDescription")}
          </Text>
          <View className="flex-row justify-between items-center">
            {[1, 2, 3, 4, 5].map((rating) => (
              <TouchableOpacity
                key={rating}
                className={`w-14 h-14 rounded-full items-center justify-center border-2 ${
                  performance >= rating
                    ? "bg-blue-600 border-blue-600"
                    : "bg-white border-gray-300"
                }`}
                onPress={() => setPerformance(rating)}
              >
                <Text
                  className={`text-xl font-bold ${
                    performance >= rating ? "text-white" : "text-gray-400"
                  }`}
                >
                  {rating}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View className="flex-row justify-between mt-2">
            <Text className="text-xs text-gray-500">
              {t("session.report.poor")}
            </Text>
            <Text className="text-xs text-gray-500">
              {t("session.report.excellent")}
            </Text>
          </View>
        </View>

        {/* Media Upload */}
        <View className="bg-white mx-6 mt-4 rounded-lg p-6 border border-gray-200">
          <Text className="text-sm font-bold text-gray-700 mb-2">
            {t("session.report.media")}
          </Text>
          <Text className="text-xs text-gray-500 mb-3">
            {t("session.report.mediaDescription")}
          </Text>

          {/* Media Grid */}
          {mediaUris.length > 0 && (
            <View className="flex-row flex-wrap mb-4">
              {mediaUris.map((uri, index) => (
                <View key={index} className="relative w-20 h-20 mr-3 mb-3">
                  <View className="w-full h-full bg-gray-200 rounded-lg items-center justify-center">
                    <Text className="text-2xl">🖼️</Text>
                  </View>
                  <TouchableOpacity
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 rounded-full items-center justify-center"
                    onPress={() => handleRemoveMedia(index)}
                  >
                    <Text className="text-white text-xs font-bold">×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Add Photo Button */}
          <TouchableOpacity
            className={`${
              isUploading ? "bg-gray-400" : "bg-blue-100"
            } rounded-lg py-3 items-center`}
            onPress={handleAddPhoto}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color="#3B82F6" />
            ) : (
              <Text className="text-blue-600 font-medium">
                📷 {t("session.report.addPhoto")}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Submit Button */}
        <View className="px-6 py-4 pb-8">
          <TouchableOpacity
            className={`${
              isSubmitting || !notes.trim() ? "bg-gray-400" : "bg-green-600"
            } rounded-lg py-4 items-center`}
            onPress={handleSubmit}
            disabled={isSubmitting || !notes.trim()}
          >
            {isSubmitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-base">
                {t("session.report.submitReport")}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
