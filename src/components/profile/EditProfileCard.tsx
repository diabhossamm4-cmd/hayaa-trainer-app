import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  selectAuth,
  selectUser,
  updateProfile,
  uploadProfilePicture,
} from "../../store/slices/authSlice";
import { getLocalizedName } from "../../store/types";

const IMAGE_BASE_URL = "https://hayah-test.luxies-solutions.com/api/v1";

const getValidImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/storage/")) return `${IMAGE_BASE_URL}${url}`;
  return null;
};

interface EditProfileCardProps {
  visible: boolean;
  onClose: () => void;
}

export function EditProfileCard({ visible, onClose }: EditProfileCardProps) {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const { tokens } = useAppSelector(selectAuth);
  const imageHeaders = tokens?.accessToken
    ? { Authorization: `Bearer ${tokens.accessToken}` }
    : undefined;

  // Form state
  const [name, setName] = useState(
    user?.name ? getLocalizedName(user.name, i18n.language as "ar" | "en") : "",
  );
  const [phone, setPhone] = useState(user?.phone || "");
  const [isLoading, setIsLoading] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [localImageUri, setLocalImageUri] = useState<string | null>(null);

  useEffect(() => {
    if (visible && user) {
      setName(getLocalizedName(user.name, i18n.language as "ar" | "en"));
      setPhone(user.phone || "");
    }
  }, [visible, user, i18n.language]);

  // Handle upload profile picture
  const handleUploadProfilePicture = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadingPicture(true);
        setLocalImageUri(result.assets[0].uri);
        await dispatch(uploadProfilePicture(result.assets[0].uri)).unwrap();
        Alert.alert(t("common.success"), t("profile.pictureUpdated"));
      }
    } catch (error: any) {
      Alert.alert(
        t("common.error"),
        error?.message || t("profile.pictureUploadFailed"),
      );
    } finally {
      setUploadingPicture(false);
    }
  };

  // Handle save
  const handleSave = async () => {
    if (typeof name === "string" && !name.trim()) {
      Alert.alert(t("common.error"), t("profile.nameRequired") || (i18n.language === "ar" ? "الاسم مطلوب" : "Name is required"));
      return;
    }

    setIsLoading(true);

    try {
      await dispatch(
        updateProfile({
          name: { ar: name.trim(), en: name.trim() },
        }),
      ).unwrap();

      Alert.alert(
        t("common.success"),
        t("profile.profileUpdated") || "Profile updated successfully!",
        [
          {
            text: t("common.done"),
            onPress: () => {
              onClose();
            },
          },
        ],
      );
    } catch (error: any) {
      Alert.alert(t("common.error"), error?.message || "فشل تحديث البيانات");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* ✅ Blurred/Faded Background - باهت */}
      <View className="flex-1 bg-black/40 justify-center items-center px-6">
        {/* ✅ Gray Card Container - برواز رمادي */}
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="w-full max-w-sm">
        <View className="bg-[#D9D9D9] rounded-3xl w-full overflow-hidden shadow-lg">
          <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
            {/* Header - Edit Profile Title */}
            <View className="items-center mt-4 pt-8 pb-4">
              <Text className="text-2xl font-bold text-gray-900">
                {t("profile.editDetails")}
              </Text>
            </View>

            {/* Avatar Section */}
            <View className="items-center pb-6">
              <View className="relative">
                <View className="w-32 h-32 rounded-full border-4 border-blue-500 overflow-hidden bg-blue-500">
                  {localImageUri || getValidImageUrl(user?.image || user?.profileImage) ? (
                    <Image
                      source={{
                        uri: localImageUri ?? getValidImageUrl(user?.image || user?.profileImage)!,
                        headers: localImageUri ? undefined : imageHeaders,
                      }}
                      style={{ width: "100%", height: "100%" }}
                    />
                  ) : (
                    <View className="w-full h-full items-center justify-center">
                      <Text className="text-5xl text-white font-bold">
                        {name?.charAt(0) || "M"}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Upload Picture Button */}
                <TouchableOpacity
                  className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-3 border-2 border-white"
                  onPress={handleUploadProfilePicture}
                  disabled={uploadingPicture}
                >
                  {uploadingPicture ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text className="text-lg">📷</Text>
                  )}
                </TouchableOpacity>
              </View>
              <Text className="text-sm text-gray-600 mt-3">{user?.email}</Text>
            </View>

            {/* Form Container */}
            <View className="px-6 pb-8">
              {/* Name Input */}
              <View className="mb-5">
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  {t("profile.name") || "Name"}
                </Text>
                <TextInput
                  className="border border-gray-400 rounded-2xl px-4 py-3 text-base text-gray-900 bg-white"
                  placeholder={i18n.language === "ar" ? "أدخل اسمك" : "Enter your name"}
                  value={name}
                  onChangeText={setName}
                  editable={!isLoading}
                  placeholderTextColor="#999"
                />
              </View>

              {/* Phone Input - read only */}
              <View className="mb-6">
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  {t("profile.phone") || "Phone No."}
                </Text>
                <TextInput
                  className="border border-gray-300 rounded-2xl px-4 py-3 text-base text-gray-400 bg-gray-100"
                  placeholder="05XXXXXXXX"
                  value={phone}
                  editable={false}
                  placeholderTextColor="#999"
                />
              </View>

              {/* Update Button */}
              <TouchableOpacity
                className={`${
                  isLoading || (typeof name === "string" && !name.trim())
                    ? "bg-gray-400"
                    : "bg-blue-600"
                } rounded-2xl py-4 items-center mb-4`}
                onPress={handleSave}
                disabled={
                  isLoading || (typeof name === "string" && !name.trim())
                }
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-base">
                    {t("common.save") || "Update"}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Back Button */}
              <TouchableOpacity onPress={onClose} className="items-center py-3">
                <Text className="text-blue-600 font-medium text-base">
                  {t("common.back") || "Back"}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
