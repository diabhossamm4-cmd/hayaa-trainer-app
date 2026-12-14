/**
 * Profile Screen - Enhanced with Picture Upload & Full Features
 */

import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
// import { Image } from "expo-image";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  deleteAccount,
  fetchProfile,
  logout,
  selectAuth,
  selectAuthLoading,
  selectUser,
  uploadProfilePicture,
} from "@/store/slices/authSlice";
import {
  fetchNotifications,
  selectUnreadCount,
} from "@/store/slices/notificationsSlice";
import { getLocalizedName } from "@/store/types";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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
import { ChangePasswordCard } from "../../src/components/profile/ChangePasswordCard";
import { EditProfileCard } from "../../src/components/profile/EditProfileCard";
import { changeLanguage } from "../../src/locales/i18n.config";

const IMAGE_BASE_URL = "https://hayah-test.luxies-solutions.com";

const getValidImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/storage/")) return `${IMAGE_BASE_URL}${url}`;
  return null;
};

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  // States
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [showEditCard, setShowEditCard] = useState(false);
  const [imageError, setImageError] = useState(false);
  // Selectors
  const user = useAppSelector(selectUser);
  useAppSelector(selectAuth);
  const isAuthLoading = useAppSelector(selectAuthLoading);
  const unreadCount = useAppSelector(selectUnreadCount);

  const isArabic = i18n.language === "ar";

  const firstName = user?.name
    ? getLocalizedName(user.name, i18n.language as "ar" | "en").split(" ")[0]
    : "";

  const getDynamicGreeting = () => {
    const hour = new Date().getHours();
    if (isArabic) {
      if (hour < 12) return "صباح الخير";
      if (hour < 17) return "مساء الخير";
      return "مساء النور";
    }
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const formatHeaderDate = () =>
    new Date().toLocaleDateString(isArabic ? "ar-EG" : "en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });

  const preferredImageUrl = useMemo(() => {
    console.log(
      "[Profile] user.image:",
      user?.image,
      "user.profileImage:",
      user?.profileImage,
    );
    const rawUrl =
      (user as any)?.signed_image_url ||
      (user as any)?.image_url ||
      getValidImageUrl(user?.image || user?.profileImage);
    console.log("[Profile] preferredImageUrl:", rawUrl);
    return rawUrl || null;
  }, [user]);

  const imageSource = useMemo(() => {
    if (!preferredImageUrl) return null;
    return { uri: preferredImageUrl };
  }, [preferredImageUrl]);

  useEffect(() => {
    setImageError(false);
  }, [preferredImageUrl]);

  useEffect(() => {
    dispatch(fetchNotifications());
    dispatch(fetchProfile());
  }, [dispatch]);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isChangingLanguage, setIsChangingLanguage] = useState(false);

  // Handle language toggle
  const toggleLanguage = async () => {
    if (isChangingLanguage) return;

    setIsChangingLanguage(true);
    try {
      const newLang = i18n.language === "ar" ? "en" : "ar";
      await changeLanguage(newLang);
    } catch (error) {
      console.error("Error toggling language:", error);
    } finally {
      setIsChangingLanguage(false);
    }
  };

  // Handle logout
  const handleLogout = () => {
    Alert.alert(t("profile.logout"), t("profile.logoutConfirm"), [
      {
        text: t("common.cancel"),
        style: "cancel",
      },
      {
        text: t("profile.logout"),
        style: "destructive",
        onPress: async () => {
          await dispatch(logout());
          router.replace("/login");
        },
      },
    ]);
  };

  // Handle delete account
  const handleDeleteAccount = async () => {
    Alert.alert(t("profile.deleteAccount"), t("profile.deleteAccountConfirm"), [
      {
        text: t("common.cancel"),
        style: "cancel",
      },
      {
        text: t("profile.deleteAccount"),
        style: "destructive",
        onPress: async () => {
          try {
            await dispatch(deleteAccount());
            Alert.alert(t("common.success"), t("profile.accountDeleted"));
            router.replace("/login");
          } catch (error) {
            Alert.alert(t("common.error"), t("profile.deleteAccountFailed"));
          }
        },
      },
    ]);
  };

  // Handle upload profile picture
  const handleUploadProfilePicture = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setUploadingPicture(true);

        // Pass the image URI directly to the thunk
        await dispatch(uploadProfilePicture(result.assets[0].uri));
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

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(fetchProfile());
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: tabBarHeight + 24,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Header with Notification Icon */}
        {/* <View className="flex-row items-center justify-between px-6 py-4"> */}
        {/* <View className="flex-row items-center gap-3">
            <View className="w-12 h-12 rounded-full border-4 border-blue-500 overflow-hidden bg-blue-500">
              {imageSource && !imageError ? (
                <Image
                  source={imageSource as any}
                  style={{ width: "100%", height: "100%" }}
                  // cachePolicy="none"
                  onError={() => setImageError(true)}
                />
              ) : (
                <View className="w-full h-full items-center justify-center">
                  <Text className="text-2xl text-white font-bold">
                    {user?.name
                      ? getLocalizedName(
                          user.name,
                          i18n.language as "ar" | "en",
                        ).charAt(0)
                      : "M"}
                  </Text>
                </View>
              )}
            </View>

            {imageSource && !imageError ? (
              <Image
                source={imageSource as any}
                className="w-10 h-10 rounded-full"
                // cachePolicy="none"
                onError={() => setImageError(true)}
              />
            ) : (
              <Image
                source={require("../../assets/images/hayaa.png")}
                className="w-10 h-10 rounded-full"
              />
            )} */}

        {/* <Text className="text-lg font-bold text-gray-900">
              {user?.name
                ? getLocalizedName(user.name, i18n.language as "ar" | "en")
                : ""}
            </Text> */}
        {/* </View> */}

        {/* <TouchableOpacity
            className="w-10 h-10 items-center justify-center bg-gray-100 rounded-full"
            onPress={() => router.push("/notifications" as any)}
          >
            <Feather name="bell" size={24} color="black" />
          </TouchableOpacity>
        </View> */}

        {/* Header */}
        <View className="px-4 pt-2 pb-2 mb-2 flex-row items-center justify-between bg-white border-b border-[#F3F4F6]">
          <View className="flex-row items-center flex-1">
            <Image
              source={require("../../assets/images/h.png")}
              resizeMode="contain"
              className="w-[88px] h-[50px] mx-3"
            />
            <View>
              <Text className="text-[13px] font-medium text-[#1F2937]">
                {getDynamicGreeting()}
                {isArabic ? "👋" : "👋"} {firstName} !
              </Text>
              <Text
                className={`text-[11px] text-[#2054aeda] ${isArabic ? "text-left" : "text-left"}`}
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

        {/* Profile Card */}
        <View className="bg-[#D9D9D9] mx-6 mt-4 rounded-3xl p-6 items-center">
          {/* Avatar with Blue Border & Upload Button */}
          <View className="mb-6 relative">
            <View
              style={{
                width: 128,
                height: 128,
                borderRadius: 64,
                borderWidth: 4,
                borderColor: "#3B82F6",
                backgroundColor: "#3B82F6",
                overflow: "hidden",
              }}
            >
              {imageSource && !imageError ? (
                <Image
                  source={imageSource as any}
                  style={{ width: "100%", height: "100%" }}
                  onError={() => setImageError(true)}
                  onLoad={() => setImageError(false)}
                />
              ) : (
                <View
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text className="text-5xl text-white font-bold">
                    {user?.name
                      ? getLocalizedName(
                          user.name,
                          i18n.language as "ar" | "en",
                        ).charAt(0)
                      : "M"}
                  </Text>
                </View>
              )}
            </View>
            {/* {imageError && (
              <Text className="text-xs text-red-500 text-center mt-2">
                {i18n.language === "ar"
                  ? "تعذر تحميل الصورة"
                  : "Failed to load image"}
              </Text>
            )} */}

            {/* Upload Picture Button */}
            {/* <TouchableOpacity
              className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-3 border-2 border-white"
              onPress={handleUploadProfilePicture}
              disabled={uploadingPicture}
            >
              {uploadingPicture ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-lg">📷</Text>
              )}
            </TouchableOpacity> */}
          </View>

          {/* Name */}
          <Text className="text-2xl font-bold text-gray-900 mb-1">
            {user?.name
              ? getLocalizedName(user.name, i18n.language as "ar" | "en")
              : ""}
          </Text>

          {/* Email */}
          <Text className="text-sm text-gray-500 mb-6">
            {user?.email || ""}
          </Text>

          {/* Edit Details Button */}
          <TouchableOpacity
            className="bg-[#1A5CFF] rounded-xl py-4 px-6 items-center"
            onPress={() => setShowEditCard(true)}
          >
            <Text className="text-white font-bold text-base">
              {t("profile.editDetails")}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Options List */}
        <View className="mx-6 mt-6">
          {/* Change Password */}
          <TouchableOpacity
            className="bg-[#D9D9D9] rounded-2xl px-6 py-5 mb-4 flex-row items-center justify-between"
            onPress={() => setShowChangePassword(true)}
          >
            <Text className="text-base text-gray-900 font-medium">
              {t("profile.changePassword")}
            </Text>
            <Text className="text-gray-400">›</Text>
          </TouchableOpacity>

          {/* Availability */}
          {/* <TouchableOpacity
            className="bg-[#D9D9D9] rounded-2xl px-6 py-5 mb-4 flex-row items-center justify-between"
            onPress={() => router.push("/availability-list" as any)}
          >
            <Text className="text-base text-gray-900 font-medium">
              {t("profile.availability")}
            </Text>
            <Text className="text-gray-400">›</Text>
          </TouchableOpacity> */}

          {/* My Classes */}
          {/* <TouchableOpacity
              className="bg-[#D9D9D9] rounded-2xl px-6 py-5 mb-4 flex-row items-center justify-between"
              onPress={() => router.push("/my-classes" as any)}
            >
              <Text className="text-base text-gray-900 font-medium">
                {t("profile.myClasses")}
              </Text>
              <Text className="text-gray-400">›</Text>
            </TouchableOpacity> */}

          {/* Change Language */}
          <TouchableOpacity
            className="bg-[#D9D9D9] rounded-2xl px-6 py-5 mb-4 flex-row items-center justify-between"
            onPress={toggleLanguage}
            disabled={isChangingLanguage}
          >
            <Text className="text-base text-gray-900 font-medium">
              {i18n.language === "ar" ? "English" : "العربية"}
            </Text>
            {isChangingLanguage ? (
              <ActivityIndicator size="small" color="#9CA3AF" />
            ) : (
              <Text className="text-gray-400">›</Text>
            )}
          </TouchableOpacity>

          {/* Privacy Policy */}
          {/* <TouchableOpacity
            className="bg-[#D9D9D9] rounded-2xl px-6 py-5 mb-4 flex-row items-center justify-between"
            onPress={() => router.push("/privacy-policy" as any)}
          >
            <Text className="text-base text-gray-900 font-medium">
              {t("profile.privacyPolicy")}
            </Text>
            <Text className="text-gray-400">›</Text>
          </TouchableOpacity> */}
        </View>

        {/* Logout Button */}
        <View className="px-6 mt-4">
          <TouchableOpacity
            className={`${
              isAuthLoading ? "bg-gray-400" : "bg-[#1A5CFF]"
            } rounded-xl py-4 items-center`}
            onPress={handleLogout}
            disabled={isAuthLoading}
          >
            {isAuthLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-base">
                {t("profile.logout")}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Delete Account Link */}
        <View className="items-center py-8">
          {/* <TouchableOpacity onPress={handleDeleteAccount}>
            <Text className="text-blue-600 font-medium text-base underline">
              {t("profile.deleteAccount")}
            </Text>
          </TouchableOpacity> */}
        </View>
      </ScrollView>

      <ChangePasswordCard
        visible={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
      <EditProfileCard
        visible={showEditCard}
        onClose={() => setShowEditCard(false)}
      />
      {/* {showEditCard && (
        <View className="absolute top-0 left-0 right-0 bottom-0   bg-black/40 justify-center items-center px-2">
          <EditProfileCard
            visible={showEditCard}
            onClose={() => setShowEditCard(false)}
          />
        </View>
      )} */}
    </SafeAreaView>
  );
}
