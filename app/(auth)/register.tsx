/**
 * Register Screen
 * Trainer registration form matching API spec
 */

import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { API_ENDPOINTS, apiClient } from "../../src/api/apiClient";
import { changeLanguage } from "../../src/locales/i18n.config";
import { validateEmail } from "../../src/utils/validators";

export default function RegisterScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const isRTL = i18n.language === "ar";

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [phone, setPhone] = useState("");

  // Error state
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  // Pick image from gallery
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(t("common.error"), t("auth.imagePermissionRequired"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setProfileImage(result.assets[0].uri);
    }
  };

  // Validation
  const validate = () => {
    let isValid = true;

    setNameError("");
    setEmailError("");
    setPhoneError("");
    setPasswordError("");
    setConfirmPasswordError("");

    // Name validation
    if (!name.trim()) {
      setNameError(t("validation.required"));
      isValid = false;
    } else if (name.trim().length < 3) {
      setNameError(t("validation.minLength", { min: 3 }));
      isValid = false;
    }

    // Email validation
    if (!email) {
      setEmailError(t("validation.required"));
      isValid = false;
    } else if (!validateEmail(email)) {
      setEmailError(t("validation.invalidEmail"));
      isValid = false;
    }

    // Phone validation
    if (!phone.trim()) {
      setPhoneError(t("validation.required"));
      isValid = false;
    } else if (!/^\+?[0-9]{9,15}$/.test(phone.trim())) {
      setPhoneError(t("validation.invalidPhone"));
      isValid = false;
    }

    // Password validation
    if (!password) {
      setPasswordError(t("validation.required"));
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError(t("validation.passwordTooShort"));
      isValid = false;
    }

    // Confirm password validation
    if (!confirmPassword) {
      setConfirmPasswordError(t("validation.required"));
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError(t("validation.passwordMismatch"));
      isValid = false;
    }

    return isValid;
  };

  // Handle register
  const handleRegister = async () => {
    if (!validate()) return;

    setIsLoading(true);

    try {
      let base64Image: string | undefined;
      if (profileImage) {
        const response = await fetch(profileImage);
        const blob = await response.blob();
        base64Image = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve((reader.result as string).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }

      await apiClient.post(API_ENDPOINTS.AUTH.TRAINER_REGISTER, {
        email,
        password,
        name: { ar: name.trim(), en: name.trim() },
        phone: phone.trim() || undefined,
        ...(base64Image ? { image: base64Image } : {}),
      });

      Alert.alert(
        t("auth.registerSuccess"),
        t("auth.registerSuccessDescription"),
        [
          {
            text: t("common.done"),
            onPress: () => router.replace("/(auth)/login"),
          },
        ],
      );
    } catch (error: any) {
      Alert.alert(t("common.error"), error.message || t("errors.unknown"));
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle language
  const [isChangingLanguage, setIsChangingLanguage] = useState(false);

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

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const alignTextStyle = { textAlign: (isRTL ? "right" : "left") as "right" | "left" };

  const isFormValid = name && email && phone && password && confirmPassword && acceptedTerms;

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Blue decorative element - top */}
      <View className="absolute top-0 left-0 right-0" style={{ height: 250 }}>
        <Svg width="265" height="318" viewBox="0 0 265 318" fill="none">
          <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M-172.046 229.215C-79.6166 243.411 -40.8326 220.941 5.59833 125.864C33.2413 69.2903 52.3567 57.3502 115.154 57.1437C181.382 57.0256 206.184 46.6831 229.851 9.33548C241.574 -9.13708 255.294 -51.6108 257.428 -75.6915C258.49 -87.2726 256.746 -93.8289 251.932 -96.12C243.622 -100.013 182.336 -113.112 135.454 -120.96C117.138 -124.008 116.486 -123.718 111.656 -110.932C99.7186 -79.276 87.4877 -69.4551 62.2727 -71.654C56.4142 -72.1452 32.4928 -74.0068 29.7135 -74.386C-45.8803 -83.3869 -65.1174 -70.0968 -111.338 22.8484C-132.407 65.2478 -147.975 76.3848 -179.185 71.1264C-183.042 70.4662 -182.873 69.8205 -185.491 88.2492C-186.45 95.0216 -193.124 124.596 -200.229 154.058C-217.765 226.621 -219.636 221.873 -172.046 229.215ZM-174.094 107.683C-169.013 80.6869 -169.954 82.9745 -163.692 83.6859C-145.503 85.8952 -134.865 81.3003 -120.222 65.3162C-110.906 55.1961 -100.176 36.1194 -89.0823 10.3454C-61.1687 -54.3312 -34.358 -68.4099 45.7911 -60.9844C76.2413 -58.1114 84.0774 -58.1407 91.5102 -61.0382C111.503 -68.8354 116.009 -89.6499 122.324 -110.338C122.324 -110.338 148.861 -105.262 153.07 -104.625C161.998 -103.103 162.011 -104.481 152.907 -85.9015C139.831 -59.1476 129.175 -47.4199 110.668 -39.5808C91.6459 -31.5304 78.7247 -30.9848 21.466 -36.1267C-34.335 -41.1188 -57.2079 -20.9482 -89.8711 61.9465C-111.857 117.577 -130.925 132.868 -171.565 127.569L-177.69 126.777L-174.094 107.683ZM-179.672 135.701C-174.755 135.832 -164.622 135.826 -159.898 136.251C-116.62 139.821 -98.3582 124.088 -73.7109 61.7835C-51.0875 4.59249 -44.5358 -4.63642 -17.7436 -16.8776C-4.55134 -22.8787 7.01019 -25.2743 18.7553 -24.3997C36.2792 -23.1698 9.23053 -25.8467 78.6559 -21.4473C127.478 -18.3897 165.198 -47.8142 172.399 -94.8655L173.241 -100.748C187.034 -99.3389 213.581 -92.5335 242.579 -87.6216C242.551 -87.5138 232.332 -38.6013 224.705 -19.0611C206.209 28.0391 166.548 49.0136 101.973 45.8788C44.7994 43.0616 14.5916 61.7804 -9.99608 115.466C-38.8098 178.296 -62.9284 204.129 -104.095 216.306C-119.949 221.038 -161.966 221.021 -184.805 216.333L-197.046 213.831L-179.672 135.701Z"
            fill="#2563EB"
          />
        </Svg>
      </View>

      {/* Blue decorative element - bottom */}

      <View
        pointerEvents="none"
        className="absolute bottom-0 right-0"
        style={{ height: 250 }}
      >
        <Svg width="203" height="263" viewBox="0 0 203 263" fill="none">
          <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M48.9541 421.215C141.383 435.411 180.167 412.941 226.598 317.864C254.241 261.29 273.357 249.35 336.154 249.144C402.382 249.026 427.184 238.683 450.851 201.336C462.574 182.863 476.294 140.389 478.428 116.309C479.49 104.727 477.746 98.1711 472.932 95.8801C464.622 91.9867 403.336 78.8877 356.454 71.0401C338.138 67.9919 337.486 68.2818 332.656 81.068C320.719 112.724 308.488 122.545 283.273 120.346C277.414 119.855 253.493 117.993 250.714 117.614C175.12 108.613 155.883 121.903 109.662 214.848C88.5926 257.248 73.0253 268.385 41.8155 263.127C37.9582 262.466 38.1265 261.821 35.5095 280.249C34.5497 287.022 27.8757 316.596 20.7705 346.058C3.23456 418.621 1.36382 413.873 48.9541 421.215ZM46.906 299.683C51.9869 272.687 51.0463 274.975 57.3079 275.686C75.4974 277.895 86.1345 273.3 100.778 257.316C110.094 247.196 120.824 228.12 131.918 202.345C159.831 137.669 186.642 123.59 266.791 131.016C297.241 133.889 305.077 133.859 312.51 130.962C332.503 123.165 337.009 102.35 343.324 81.662C343.324 81.662 369.861 86.7383 374.07 87.375C382.998 88.8968 383.011 87.519 373.907 106.099C360.831 132.853 350.175 144.58 331.668 152.419C312.646 160.47 299.725 161.015 242.466 155.873C186.665 150.881 163.792 171.052 131.129 253.947C109.143 309.577 90.0747 324.868 49.4352 319.569L43.3098 318.777L46.906 299.683ZM41.3284 327.702C46.2448 327.832 56.3775 327.826 61.1018 328.252C104.38 331.821 122.642 316.088 147.289 253.784C169.913 196.593 176.464 187.364 203.256 175.122C216.449 169.121 228.01 166.726 239.755 167.6C257.279 168.83 230.231 166.153 299.656 170.553C348.478 173.61 386.198 144.186 393.399 97.1346L394.241 91.2526C408.034 92.6611 434.581 99.4666 463.579 104.379C463.551 104.486 453.332 153.399 445.705 172.939C427.209 220.039 387.548 241.014 322.973 237.879C265.799 235.062 235.592 253.78 211.004 307.466C182.19 370.296 158.072 396.129 116.905 408.306C101.051 413.038 59.034 413.021 36.1948 408.333L23.954 405.831L41.3284 327.702Z"
            fill="#2563EB"
          />
        </Svg>
      </View>
      <KeyboardAwareScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        enableOnAndroid={true}
        extraScrollHeight={200}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          className="flex-1"
        >
          <View className="flex-1 px-6 py-8" style={{ overflow: "hidden" }}>
            {/* Language Toggle */}
            <TouchableOpacity
              onPress={toggleLanguage}
              disabled={isChangingLanguage}
              className={`absolute top-4 right-6 bg-gray-100 px-4 py-2 rounded-full z-10 ${
                isChangingLanguage ? "opacity-50" : ""
              }`}
            >
              {isChangingLanguage ? (
                <ActivityIndicator color="#374151" size="small" />
              ) : (
                <Text className="text-sm font-medium text-gray-700">
                  {i18n.language === "ar" ? "English" : "عربي"}
                </Text>
              )}
            </TouchableOpacity>

            {/* Profile Image Picker */}
            <View className="items-center mb-6 mt-8">
              {/* <TouchableOpacity
                onPress={pickImage}
                disabled={isLoading}
                className="w-24 h-24 rounded-full items-center justify-center mb-3 overflow-hidden"
                style={{ backgroundColor: profileImage ? "transparent" : "#2563EB" }}
              >
                {profileImage ? (
                  <Image
                    source={{ uri: profileImage }}
                    className="w-24 h-24 rounded-full"
                  />
                ) : (
                  <Image source={require("../../assets/images/hayaa.png")} />
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={pickImage} disabled={isLoading}>
                <Text className="text-sm text-blue-600 font-medium">
                  {t("auth.addProfileImage")}
                </Text>
              </TouchableOpacity> */}
              <Text className="text-2xl font-bold text-gray-900 mb-2 mt-3">
                {t("auth.register")}
              </Text>
              <Text className="text-base text-gray-600">
                {t("auth.registerDescription")}
              </Text>
            </View>

            {/* Name Input */}
            <View className="mb-4">
              <Text
                className={`text-sm font-medium text-gray-700 mb-2 ${isRTL ? "text-right" : "text-left"}`}
                // className={`text-sm font-medium text-gray-700 mb-2 ${isRTL ? "text-left" : "text-right"}`}
              >
                {t("auth.fullName")}
              </Text>
              <TextInput
                className={`border ${nameError ? "border-red-500" : "border-gray-300"} rounded-lg px-4 py-3 text-base text-gray-900 ${isRTL ? "text-right" : "text-left"}`}
                placeholder={t("auth.fullNamePlaceholder")}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setNameError("");
                }}
                autoCapitalize="words"
                editable={!isLoading}
              />
              {nameError ? (
                <Text className="text-red-500 text-xs mt-1">{nameError}</Text>
              ) : null}
            </View>

            {/* Email Input */}
            <View className="mb-4">
              <Text
                className={`text-sm font-medium text-gray-700 mb-2 ${isRTL ? "text-right" : "text-left"}`}
              >
                {t("auth.email")}
              </Text>
              <TextInput
                className={`border ${emailError ? "border-red-500" : "border-gray-300"} rounded-lg px-4 py-3 text-base text-gray-900 `}
                placeholder="trainer@hayah.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setEmailError("");
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
              {emailError ? (
                <Text className="text-red-500 text-xs mt-1">{emailError}</Text>
              ) : null}
            </View>

            {/* Phone Input */}
            <View className="mb-4">
              <Text
                className={`text-sm font-medium text-gray-700 mb-2 ${isRTL ? "text-right" : "text-left"}`}
              >
                {t("auth.phone")}
              </Text>
              <TextInput
                className={`border ${phoneError ? "border-red-500" : "border-gray-300"} rounded-lg px-4 py-3 text-base text-gray-900 `}
                placeholder="+966500000000"
                value={phone}
                onChangeText={(text) => {
                  setPhone(text);
                  setPhoneError("");
                }}
                keyboardType="phone-pad"
                editable={!isLoading}
              />
              {phoneError ? (
                <Text className="text-red-500 text-xs mt-1">{phoneError}</Text>
              ) : null}
            </View>

            {/* Password Input */}
            <View className="mb-4">
              <Text
                className={`text-sm font-medium text-gray-700 mb-2 ${isRTL ? "text-right" : "text-left"}`}
              >
                {t("auth.password")}
              </Text>
              <View className="relative">
                <TextInput
                  className={`border ${passwordError ? "border-red-500" : "border-gray-300"} rounded-lg px-4 py-3 text-base text-gray-900`}
                  placeholder="••••••••"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setPasswordError("");
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                <TouchableOpacity
                  className={`absolute ${isRTL ? "left-4" : "right-4"} top-3`}
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  <Text className="text-sm text-gray-600">
                    {showPassword ? "👁️" : "👁️‍🗨️"}
                  </Text>
                </TouchableOpacity>
              </View>
              {passwordError ? (
                <Text className="text-red-500 text-xs mt-1">
                  {passwordError}
                </Text>
              ) : null}
            </View>

            {/* Confirm Password Input */}
            <View className="mb-6">
              <Text
                className={`text-sm font-medium text-gray-700 mb-2 ${isRTL ? "text-right" : "text-left"}`}
              >
                {t("auth.confirmPassword")}
              </Text>
              <View className="relative">
                <TextInput
                  className={`border ${confirmPasswordError ? "border-red-500" : "border-gray-300"} rounded-lg px-4 py-3 text-base text-gray-900`}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    setConfirmPasswordError("");
                  }}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                <TouchableOpacity
                  className={`absolute ${isRTL ? "left-4" : "right-4"} top-3`}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isLoading}
                >
                  <Text className="text-sm text-gray-600">
                    {showConfirmPassword ? "👁️" : "👁️‍🗨️"}
                  </Text>
                </TouchableOpacity>
              </View>
              {confirmPasswordError ? (
                <Text className="text-red-500 text-xs mt-1">
                  {confirmPasswordError}
                </Text>
              ) : null}
            </View>

            {/* Terms & Conditions */}
            <View
              className={`mt-4 mb-5 flex-row items-start rounded-xl border border-gray-300 bg-gray-100 px-3 py-3 ${isRTL ? "flex-row-reverse" : ""} ${isLoading ? "opacity-60" : ""}`}
            >
              <TouchableOpacity
                onPress={() => !isLoading && setAcceptedTerms(!acceptedTerms)}
                activeOpacity={0.8}
                disabled={isLoading}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedTerms, disabled: isLoading }}
                accessibilityLabel={isRTL ? "أوافق على الشروط والأحكام" : "I accept the Terms and Conditions"}
              >
                <View
                  className={`mt-0.5 h-6 w-6 rounded-md border-2 items-center justify-center ${acceptedTerms ? "border-blue-600 bg-blue-600" : "border-gray-400 bg-white"} ${isRTL ? "ml-3" : "mr-3"}`}
                >
                  {acceptedTerms && <Ionicons name="checkmark" size={16} color="white" />}
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1"
                onPress={() => setShowTermsModal(true)}
                activeOpacity={0.7}
                disabled={isLoading}
              >
                <Text className="text-sm leading-5 text-gray-700" style={alignTextStyle}>
                  {isRTL ? "أوافق على الشروط والأحكام" : "I accept the Terms and Conditions"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Terms Modal */}
            <Modal
              visible={showTermsModal}
              animationType="slide"
              transparent
              onRequestClose={() => setShowTermsModal(false)}
            >
              <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[75%] rounded-t-3xl bg-white px-5 pt-5 pb-6">
                  <View className={`mb-4 flex-row items-center justify-between ${isRTL ? "flex-row-reverse" : ""}`}>
                    <Text className="text-lg font-bold text-black">
                      {isRTL ? "الشروط والأحكام" : "Terms & Conditions"}
                    </Text>
                    <TouchableOpacity onPress={() => setShowTermsModal(false)} className="rounded-full p-1">
                      <Ionicons name="close" size={24} color="#111827" />
                    </TouchableOpacity>
                  </View>
                  <ScrollView showsVerticalScrollIndicator={false}>
                    <Text className="text-sm leading-6 text-gray-700" style={alignTextStyle}>
                      {isRTL
                        ? "باستخدامك لهذا التطبيق، فإنك توافق على الالتزام بسياسات الاستخدام والخصوصية الخاصة بنا. يتم استخدام بياناتك فقط لتحسين تجربة الخدمة وإدارة الحساب بشكل آمن. أنت مسؤول عن صحة المعلومات المدخلة، ويحق للإدارة تحديث هذه الشروط عند الحاجة. استمرارك في استخدام التطبيق يعني موافقتك على أي تحديثات مستقبلية."
                        : "By using this app, you agree to comply with our usage and privacy policies. Your data is used only to improve service experience and securely manage your account. You are responsible for providing accurate information, and the administration may update these terms when needed. Continued use of the app means you accept any future updates."}
                    </Text>
                  </ScrollView>
                  <TouchableOpacity
                    className="mt-5 rounded-xl bg-[#1A5CFF] py-3 items-center"
                    onPress={() => setShowTermsModal(false)}
                  >
                    <Text className="text-base font-bold text-white">
                      {isRTL ? "إغلاق" : "Close"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* Register Button */}
            <TouchableOpacity
              className={`${isLoading || !isFormValid ? "bg-[#2563EB]/70" : "bg-[#2563EB]"} rounded-lg py-4 items-center mb-4`}
              onPress={handleRegister}
              disabled={isLoading || !isFormValid}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-bold text-base">
                  {t("auth.register")}
                </Text>
              )}
            </TouchableOpacity>

            {/* Already have account */}
            <View className="flex-row items-center justify-center">
              <Text className="text-sm text-gray-600">
                {t("auth.alreadyHaveAccount")}{" "}
              </Text>
              <TouchableOpacity
                onPress={() => router.replace("/login")}
                disabled={isLoading}
              >
                <Text className="text-sm text-blue-600 font-medium">
                  {t("auth.login")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
