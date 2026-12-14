/**
 * Forgot & Reset Password Screen
 * Four-step password recovery flow
 * Step 1: Enter email and request reset code
 * Step 2: Enter 5-digit OTP code
 * Step 3: Password reset confirmation
 * Step 4: Set new password
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";
import { useAuth } from "@/store/hooks";
import { validateEmail } from "../../src/utils/validators";

type Step = 'email' | 'otp' | 'success' | 'newPassword';

export default function ForgotPasswordScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { forgotPassword, resetPassword } = useAuth();
  const isRTL = i18n.language === 'ar';

  // Current step
  const [currentStep, setCurrentStep] = useState<Step>('email');

  // Step 1: Email
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  // Step 2: OTP
  const [otp, setOtp] = useState<string[]>(["", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const otpRefs = useRef<(TextInput | null)[]>([]);

  // Step 4: New password
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  // Back navigation
  const handleBack = () => {
    switch (currentStep) {
      case 'email':
        router.back();
        break;
      case 'otp':
        setCurrentStep('email');
        break;
      case 'success':
        setCurrentStep('otp');
        break;
      case 'newPassword':
        setCurrentStep('success');
        break;
    }
  };

  // Email validation
  const validateEmailStep = () => {
    setEmailError("");
    if (!email) {
      setEmailError(t("validation.required"));
      return false;
    }
    if (!validateEmail(email)) {
      setEmailError(t("validation.invalidEmail"));
      return false;
    }
    return true;
  };

  // Step 1: Send code
  const handleSendCode = async () => {
    if (!validateEmailStep()) return;

    setIsLoading(true);
    try {
      const result = await forgotPassword({ email });
      if (result.success) {
        setCurrentStep('otp');
        startResendCountdown();
      } else {
        setEmailError(result.error || t("errors.unknown"));
      }
    } catch (error: any) {
      setEmailError(error.message || t("errors.unknown"));
    } finally {
      setIsLoading(false);
    }
  };

  // OTP input handlers
  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otp];

    // Handle paste: distribute digits across boxes
    const digits = text.replace(/[^0-9]/g, '');
    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 5).split('');
      for (let i = 0; i < 5; i++) {
        newOtp[i] = pastedDigits[i] || "";
      }
      setOtp(newOtp);
      setOtpError("");
      const lastIndex = Math.min(pastedDigits.length - 1, 4);
      otpRefs.current[lastIndex]?.focus();
      return;
    }

    const digit = digits.slice(-1);
    newOtp[index] = digit;
    setOtp(newOtp);
    setOtpError("");

    // Auto-advance to next box
    if (digit && index < 4) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
      const newOtp = [...otp];
      newOtp[index - 1] = "";
      setOtp(newOtp);
    }
  };

  // Step 2: Verify code (client-side only, actual verification at step 4)
  const handleVerifyCode = () => {
    const code = otp.join("");
    if (code.length < 5) {
      setOtpError(t("auth.codeMinLength"));
      return;
    }
    setCurrentStep('success');
  };

  // Step 3: Confirm -> go to new password
  const handleConfirm = () => {
    setCurrentStep('newPassword');
  };

  // Step 4: Update password
  const handleUpdatePassword = async () => {
    let isValid = true;
    setPasswordError("");
    setConfirmPasswordError("");

    if (!newPassword) {
      setPasswordError(t("validation.required"));
      isValid = false;
    } else if (newPassword.length < 8) {
      setPasswordError(t("auth.passwordMinLength"));
      isValid = false;
    }

    if (!confirmPassword) {
      setConfirmPasswordError(t("validation.required"));
      isValid = false;
    } else if (newPassword !== confirmPassword) {
      setConfirmPasswordError(t("validation.passwordMismatch"));
      isValid = false;
    }

    if (!isValid) return;

    setIsLoading(true);
    try {
      const code = otp.join("");
      const result = await resetPassword({ email, code, newPassword });
      if (result.success) {
        router.replace("/(auth)/login");
      } else {
        setPasswordError(result.error || t("errors.unknown"));
      }
    } catch (error: any) {
      setPasswordError(error.message || t("errors.unknown"));
    } finally {
      setIsLoading(false);
    }
  };

  // Resend countdown
  const startResendCountdown = () => {
    setResendCountdown(60);
    const interval = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Resend code
  const handleResendCode = async () => {
    if (resendCountdown > 0) return;

    setIsLoading(true);
    try {
      const result = await forgotPassword({ email });
      if (result.success) {
        startResendCountdown();
      }
    } catch (error: any) {
      setOtpError(error.message || t("errors.unknown"));
    } finally {
      setIsLoading(false);
    }
  };

  // Common header for all steps
  const renderHeader = (titleKey: string, subtitleKey: string, subtitleParams?: Record<string, string>) => (
    <>
      <View
        style={{ justifyContent: "center" }}
        className="flex-row mt-8 mb-1"
      >
        <TouchableOpacity onPress={handleBack} className="mt-8 mr-4">
          <Ionicons name="arrow-back" size={23} color="black" />
        </TouchableOpacity>
        <View className="flex-1" />
      </View>

      <View className="items-center mb-1">
        <Image
          source={require("../../assets/images/hayaa.png")}
          className="w-128 h-64 object-contain"
          resizeMode="contain"
        />
      </View>

      <Text className={`text-2xl font-bold text-black mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
        {t(titleKey)}
      </Text>

      <Text className={`text-base text-gray-500 mb-6 ${isRTL ? 'text-right' : 'text-left'}`}>
        {t(subtitleKey, subtitleParams)}
      </Text>
    </>
  );

  // Step 1: Email
  const renderEmailStep = () => (
    <>
      {renderHeader("auth.forgetPasswordTitle", "auth.forgetPasswordSubtitle")}

      <Text className={`text-lg font-semibold text-black mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
        {t("auth.yourEmail")}
      </Text>

      <TextInput
        className={`border ${emailError ? "border-red-500" : "border-gray-300"} rounded-xl px-4 py-4 text-base text-gray-900 bg-white mb-2 ${isRTL ? 'text-right' : 'text-left'}`}
        placeholder={t("auth.emailPlaceholder")}
        placeholderTextColor="#9CA3AF"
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
        <Text className="text-red-500 text-xs mt-1 mb-6">{emailError}</Text>
      ) : (
        <View className="mb-6" />
      )}

      <TouchableOpacity
        className={`${isLoading || !email ? "bg-gray-400" : "bg-[#2563EB]"} rounded-2xl py-4 items-center`}
        onPress={handleSendCode}
        disabled={isLoading || !email}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white font-semibold text-lg">
            {t("auth.resetPasswordButton")}
          </Text>
        )}
      </TouchableOpacity>
    </>
  );

  // Step 2: OTP
  const renderOtpStep = () => (
    <>
      {renderHeader("auth.checkYourEmail", "auth.checkYourEmailSubtitle", { email })}

      <Text className={`text-sm text-gray-500 mb-6 ${isRTL ? 'text-right' : 'text-left'}`}>
        {t("auth.enterDigitCode")}
      </Text>

      <View className={`flex-row justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            ref={(ref) => { otpRefs.current[index] = ref; }}
            className={`border ${otpError ? "border-red-500" : digit ? "border-[#2563EB]" : "border-gray-300"} rounded-xl w-14 h-14 text-center text-2xl font-bold text-gray-900 bg-white`}
            value={digit}
            onChangeText={(text) => handleOtpChange(text, index)}
            onKeyPress={(e) => handleOtpKeyPress(e, index)}
            keyboardType="number-pad"
            maxLength={1}
            editable={!isLoading}
            selectTextOnFocus
          />
        ))}
      </View>
      {otpError ? (
        <Text className="text-red-500 text-xs mt-1 mb-4">{otpError}</Text>
      ) : null}

      <TouchableOpacity
        className={`${isLoading || otp.join("").length < 5 ? "bg-gray-400" : "bg-[#2563EB]"} rounded-2xl py-4 items-center mb-4`}
        onPress={handleVerifyCode}
        disabled={isLoading || otp.join("").length < 5}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white font-semibold text-lg">
            {t("auth.verifyCode")}
          </Text>
        )}
      </TouchableOpacity>

      <View className="flex-row justify-center mt-2">
        <Text className="text-sm text-gray-500">
          {t("auth.haventGotEmail")}{" "}
        </Text>
        {resendCountdown > 0 ? (
          <Text className="text-sm text-gray-500">
            ({resendCountdown}s)
          </Text>
        ) : (
          <TouchableOpacity onPress={handleResendCode} disabled={isLoading}>
            <Text className="text-sm text-[#2563EB] font-medium underline">
              {t("auth.resendEmail")}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </>
  );

  // Step 3: Success confirmation
  const renderSuccessStep = () => (
    <>
      {renderHeader("auth.passwordResetConfirmTitle", "auth.passwordResetConfirmSubtitle")}

      <TouchableOpacity
        className="bg-[#2563EB] rounded-2xl py-4 items-center"
        onPress={handleConfirm}
      >
        <Text className="text-white font-semibold text-lg">
          {t("common.confirm")}
        </Text>
      </TouchableOpacity>
    </>
  );

  // Step 4: New password
  const renderNewPasswordStep = () => (
    <>
      {renderHeader("auth.setNewPasswordTitle", "auth.setNewPasswordSubtitle")}

      <Text className={`text-lg font-semibold text-black mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
        {t("auth.password")}
      </Text>
      <View className="relative mb-4">
        <TextInput
          className={`border ${passwordError ? "border-red-500" : "border-gray-300"} rounded-xl px-4 py-4 text-base text-gray-900 bg-white ${isRTL ? 'text-right pr-12' : 'text-left pl-4 pr-12'}`}
          placeholder={t("auth.passwordPlaceholder")}
          placeholderTextColor="#9CA3AF"
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            setPasswordError("");
          }}
          secureTextEntry={!showNewPassword}
          autoCapitalize="none"
          editable={!isLoading}
        />
        <TouchableOpacity
          className={`absolute ${isRTL ? 'left-4' : 'right-4'} top-4`}
          onPress={() => setShowNewPassword(!showNewPassword)}
        >
          <Ionicons
            name={showNewPassword ? "eye-off-outline" : "eye-outline"}
            size={24}
            color="#6B7280"
          />
        </TouchableOpacity>
      </View>
      {passwordError ? (
        <Text className="text-red-500 text-xs mt-1 mb-2">{passwordError}</Text>
      ) : null}

      <Text className={`text-lg font-semibold text-black mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
        {t("auth.confirmPassword")}
      </Text>
      <View className="relative mb-6">
        <TextInput
          className={`border ${confirmPasswordError ? "border-red-500" : "border-gray-300"} rounded-xl px-4 py-4 text-base text-gray-900 bg-white ${isRTL ? 'text-right pr-12' : 'text-left pl-4 pr-12'}`}
          placeholder={t("auth.confirmPasswordPlaceholder")}
          placeholderTextColor="#9CA3AF"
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
          className={`absolute ${isRTL ? 'left-4' : 'right-4'} top-4`}
          onPress={() => setShowConfirmPassword(!showConfirmPassword)}
        >
          <Ionicons
            name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
            size={24}
            color="#6B7280"
          />
        </TouchableOpacity>
      </View>
      {confirmPasswordError ? (
        <Text className="text-red-500 text-xs mt-1 mb-2">{confirmPasswordError}</Text>
      ) : null}

      <TouchableOpacity
        className={`${isLoading || !newPassword || !confirmPassword ? "bg-gray-400" : "bg-[#2563EB]"} rounded-2xl py-4 items-center`}
        onPress={handleUpdatePassword}
        disabled={isLoading || !newPassword || !confirmPassword}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white font-semibold text-lg">
            {t("auth.updatePassword")}
          </Text>
        )}
      </TouchableOpacity>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Decorative SVG Top */}
      <View className="absolute top-0 left-0 right-0" style={{ height: 250 }}>
        <Svg
          width="265"
          height="318"
          viewBox="0 0 265 318"
          fill="none"
        >
          <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M-172.046 229.215C-79.6166 243.411 -40.8326 220.941 5.59833 125.864C33.2413 69.2903 52.3567 57.3502 115.154 57.1437C181.382 57.0256 206.184 46.6831 229.851 9.33548C241.574 -9.13708 255.294 -51.6108 257.428 -75.6915C258.49 -87.2726 256.746 -93.8289 251.932 -96.12C243.622 -100.013 182.336 -113.112 135.454 -120.96C117.138 -124.008 116.486 -123.718 111.656 -110.932C99.7186 -79.276 87.4877 -69.4551 62.2727 -71.654C56.4142 -72.1452 32.4928 -74.0068 29.7135 -74.386C-45.8803 -83.3869 -65.1174 -70.0968 -111.338 22.8484C-132.407 65.2478 -147.975 76.3848 -179.185 71.1264C-183.042 70.4662 -182.873 69.8205 -185.491 88.2492C-186.45 95.0216 -193.124 124.596 -200.229 154.058C-217.765 226.621 -219.636 221.873 -172.046 229.215ZM-174.094 107.683C-169.013 80.6869 -169.954 82.9745 -163.692 83.6859C-145.503 85.8952 -134.865 81.3003 -120.222 65.3162C-110.906 55.1961 -100.176 36.1194 -89.0823 10.3454C-61.1687 -54.3312 -34.358 -68.4099 45.7911 -60.9844C76.2413 -58.1114 84.0774 -58.1407 91.5102 -61.0382C111.503 -68.8354 116.009 -89.6499 122.324 -110.338C122.324 -110.338 148.861 -105.262 153.07 -104.625C161.998 -103.103 162.011 -104.481 152.907 -85.9015C139.831 -59.1476 129.175 -47.4199 110.668 -39.5808C91.6459 -31.5304 78.7247 -30.9848 21.466 -36.1267C-34.335 -41.1188 -57.2079 -20.9482 -89.8711 61.9465C-111.857 117.577 -130.925 132.868 -171.565 127.569L-177.69 126.777L-174.094 107.683ZM-179.672 135.701C-174.755 135.832 -164.622 135.826 -159.898 136.251C-116.62 139.821 -98.3582 124.088 -73.7109 61.7835C-51.0875 4.59249 -44.5358 -4.63642 -17.7436 -16.8776C-4.55134 -22.8787 7.01019 -25.2743 18.7553 -24.3997C36.2792 -23.1698 9.23053 -25.8467 78.6559 -21.4473C127.478 -18.3897 165.198 -47.8142 172.399 -94.8655L173.241 -100.748C187.034 -99.3389 213.581 -92.5335 242.579 -87.6216C242.551 -87.5138 232.332 -38.6013 224.705 -19.0611C206.209 28.0391 166.548 49.0136 101.973 45.8788C44.7994 43.0616 14.5916 61.7804 -9.99608 115.466C-38.8098 178.296 -62.9284 204.129 -104.095 216.306C-119.949 221.038 -161.966 221.021 -184.805 216.333L-197.046 213.831L-179.672 135.701Z"
            fill="#2563EB"
          />
        </Svg>
      </View>

      {/* Decorative SVG Bottom */}
      <View className="absolute bottom-0 right-0" style={{ height: 250 }}>
        <Svg
          width="203"
          height="263"
          viewBox="0 0 203 263"
          fill="none"
        >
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
        extraScrollHeight={5}
      >
        <View className="flex-1 px-6">
          {currentStep === 'email' && renderEmailStep()}
          {currentStep === 'otp' && renderOtpStep()}
          {currentStep === 'success' && renderSuccessStep()}
          {currentStep === 'newPassword' && renderNewPasswordStep()}
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
