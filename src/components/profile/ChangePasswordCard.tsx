import { Feather, Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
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
  changePassword,
  selectAuthLoading,
} from "../../store/slices/authSlice";

interface ChangePasswordCardProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangePasswordCard({
  visible,
  onClose,
}: ChangePasswordCardProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();

  // States
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Selectors
  const authLoading = useAppSelector(selectAuthLoading);

  // Validation
  const validatePasswords = (): boolean => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert(t("common.error"), "Please fill all fields");
      return false;
    }

    if (newPassword.length < 8) {
      Alert.alert(t("common.error"), t("profile.weakPassword"));
      return false;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(t("common.error"), t("profile.passwordMismatch"));
      return false;
    }

    return true;
  };

  // Handle change password
  const handleChangePassword = async () => {
    if (!validatePasswords()) return;

    setIsLoading(true);

    try {
      // Call real API via changePassword thunk
      await dispatch(
        changePassword({
          oldPassword,
          newPassword,
        }),
      ).unwrap();

      Alert.alert(t("common.success"), t("profile.passwordUpdated"), [
        {
          text: t("common.done"),
          onPress: () => {
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
            onClose();
          },
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        t("common.error"),
        error?.message || t("profile.passwordUpdateFailed"),
      );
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
      {/* ✅ Blurred Background - Overlay باهت */}
      <View className="flex-1 bg-black/40 justify-center items-center px-6">
        {/* ✅ Gray Card - Card رمادي */}
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="w-full max-w-sm">
        <View className="bg-[#D9D9D9] rounded-3xl w-full overflow-hidden shadow-lg">
          <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
            {/* Header - Title */}
            <View className="items-center pt-6 my-4 pb-4">
              <Text className="text-xl font-bold text-gray-900">
                {t("profile.changePassword")}
              </Text>
            </View>

            {/* Form Container */}
            <View className="px-6 pb-8">
              {/* Old Password Input */}
              <View className="mb-4">
                {/* <Text className="text-sm font-bold text-gray-700 mb-2">
                  {t("profile.oldPassword")}
                </Text> */}
                <View className="flex-row items-center bg-white border-2 border-gray-300 rounded-2xl px-4 py-3">
                  <Feather
                    name="key"
                    className="mr-2"
                    size={20}
                    color="#000000"
                  />
                  <TextInput
                    value={oldPassword}
                    onChangeText={setOldPassword}
                    placeholder="Enter current password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showOldPassword}
                    className="flex-1 text-base text-gray-900"
                    editable={!isLoading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowOldPassword(!showOldPassword)}
                  >
                    <Ionicons
                      name={showOldPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* New Password Input */}
              <View className="mb-4">
                {/* <Text className="text-sm font-bold text-gray-700 mb-2">
                  🔒 {t("auth.newPassword")}
                </Text> */}
                <View className="flex-row items-center bg-white border-2 border-gray-300 rounded-2xl px-4 py-3">
                  <Feather
                    name="key"
                    className="mr-2"
                    size={20}
                    color="#000000"
                  />
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="Enter new password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showNewPassword}
                    className="flex-1 text-base text-gray-900"
                    editable={!isLoading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(!showNewPassword)}
                  >
                    <Ionicons
                      name={showNewPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirm Password Input */}
              <View className="mb-6">
                {/* <Text className="text-sm font-bold text-gray-700 mb-2">
                  ✅ {t("auth.confirmPassword")}
                </Text> */}
                <View className="flex-row items-center bg-white border-2 border-gray-300 rounded-2xl px-4 py-3">
                  <Feather
                    name="key"
                    className="mr-2"
                    size={20}
                    color="#000000"
                  />
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm new password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showConfirmPassword}
                    className="flex-1 text-base text-gray-900"
                    editable={!isLoading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <Ionicons
                      name={
                        showConfirmPassword ? "eye-outline" : "eye-off-outline"
                      }
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Update Button */}
              <TouchableOpacity
                className={`${
                  isLoading || authLoading ? "bg-gray-400" : "bg-blue-600"
                } rounded-2xl py-4 items-center mb-4`}
                onPress={handleChangePassword}
                disabled={isLoading || authLoading}
              >
                {isLoading || authLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-base">
                    {t("common.save") || "Update Password"}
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
