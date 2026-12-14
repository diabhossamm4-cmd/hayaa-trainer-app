// /**
//  * Change Password Screen
//  * Uses POST /update/password endpoint
//  */

// import { Ionicons } from "@expo/vector-icons";
// import { useRouter } from "expo-router";
// import { useState } from "react";
// import { useTranslation } from "react-i18next";
// import {
//   ActivityIndicator,
//   Alert,
//   ScrollView,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { useAppDispatch, useAppSelector } from "../src/store/hooks";
// import {
//   changePassword,
//   selectAuthLoading,
//   selectUser,
// } from "../src/store/slices/authSlice";
// import { getLocalizedName } from "../src/types/auth.types";

// export default function ChangePasswordScreen() {
//   const { t, i18n } = useTranslation();
//   const dispatch = useAppDispatch();
//   const router = useRouter();
//   const locale = i18n.language as "ar" | "en";

//   // States
//   const [oldPassword, setOldPassword] = useState("");
//   const [newPassword, setNewPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");
//   const [showOldPassword, setShowOldPassword] = useState(false);
//   const [showNewPassword, setShowNewPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
//   const [isSubmitting, setIsSubmitting] = useState(false);

//   // Selectors
//   const user = useAppSelector(selectUser);
//   const isLoading = useAppSelector(selectAuthLoading);

//   // Get user display name
//   const userName = user?.name
//     ? typeof user.name === "string"
//       ? user.name
//       : getLocalizedName(user.name, locale)
//     : "User";

//   const userInitial = userName?.charAt(0)?.toUpperCase() || "U";

//   // Validation
//   const validatePasswords = (): boolean => {
//     if (!oldPassword || !newPassword || !confirmPassword) {
//       Alert.alert(t("common.error"), t("profile.fillAllFields"));
//       return false;
//     }

//     if (newPassword.length < 8) {
//       Alert.alert(t("common.error"), t("profile.weakPassword"));
//       return false;
//     }

//     if (newPassword !== confirmPassword) {
//       Alert.alert(t("common.error"), t("profile.passwordMismatch"));
//       return false;
//     }

//     return true;
//   };

//   // Handle change password
//   const handleChangePassword = async () => {
//     if (!validatePasswords()) return;

//     setIsSubmitting(true);
//     try {
//       await dispatch(
//         changePassword({
//           oldPassword,
//           newPassword,
//         }),
//       ).unwrap();

//       Alert.alert(t("common.success"), t("profile.passwordUpdated"), [
//         {
//           text: t("common.done"),
//           onPress: () => router.back(),
//         },
//       ]);

//       // Clear form
//       setOldPassword("");
//       setNewPassword("");
//       setConfirmPassword("");
//     } catch (error: any) {
//       Alert.alert(
//         t("common.error"),
//         error || t("profile.passwordUpdateFailed"),
//       );
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const loading = isLoading || isSubmitting;

//   return (
//     <SafeAreaView className="flex-1 bg-white">
//       <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
//         {/* Header */}
//         <View className="px-6 py-4 flex-row items-center justify-between">
//           <TouchableOpacity
//             onPress={() => router.back()}
//             className="w-10 h-10 items-center justify-center"
//           >
//             <Ionicons name="arrow-back" size={24} color="black" />
//           </TouchableOpacity>
//           <Text className="text-xl font-bold text-gray-900">
//             {t("profile.changePassword")}
//           </Text>
//           <View className="w-10" />
//         </View>

//         {/* Card */}
//         <View className="bg-[#F5F5F5] mx-6 mt-6 rounded-3xl p-6">
//           {/* User Avatar */}
//           <View className="items-center mb-8">
//             <View className="w-24 h-24 rounded-full border-4 border-blue-500 overflow-hidden bg-blue-500 items-center justify-center">
//               <Text className="text-4xl text-white font-bold">
//                 {userInitial}
//               </Text>
//             </View>
//             <Text className="text-lg font-bold text-gray-900 mt-3">
//               {userName}
//             </Text>
//             <Text className="text-sm text-gray-500">
//               {user?.email || "user@example.com"}
//             </Text>
//           </View>

//           {/* Old Password Input */}
//           <View className="mb-4">
//             <Text className="text-sm font-bold text-gray-700 mb-2">
//               {t("profile.oldPassword")}
//             </Text>
//             <View className="flex-row items-center bg-white border-2 border-blue-200 rounded-xl px-4 py-3">
//               <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
//               <TextInput
//                 value={oldPassword}
//                 onChangeText={setOldPassword}
//                 placeholder={t("profile.enterCurrentPassword")}
//                 placeholderTextColor="#9CA3AF"
//                 secureTextEntry={!showOldPassword}
//                 className="flex-1 ml-3 text-base text-gray-900"
//                 editable={!loading}
//               />
//               <TouchableOpacity
//                 onPress={() => setShowOldPassword(!showOldPassword)}
//               >
//                 <Ionicons
//                   name={showOldPassword ? "eye-outline" : "eye-off-outline"}
//                   size={20}
//                   color="#6B7280"
//                 />
//               </TouchableOpacity>
//             </View>
//           </View>

//           {/* New Password Input */}
//           <View className="mb-4">
//             <Text className="text-sm font-bold text-gray-700 mb-2">
//               {t("auth.newPassword")}
//             </Text>
//             <View className="flex-row items-center bg-white border-2 border-blue-200 rounded-xl px-4 py-3">
//               <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
//               <TextInput
//                 value={newPassword}
//                 onChangeText={setNewPassword}
//                 placeholder={t("profile.enterNewPassword")}
//                 placeholderTextColor="#9CA3AF"
//                 secureTextEntry={!showNewPassword}
//                 className="flex-1 ml-3 text-base text-gray-900"
//                 editable={!loading}
//               />
//               <TouchableOpacity
//                 onPress={() => setShowNewPassword(!showNewPassword)}
//               >
//                 <Ionicons
//                   name={showNewPassword ? "eye-outline" : "eye-off-outline"}
//                   size={20}
//                   color="#6B7280"
//                 />
//               </TouchableOpacity>
//             </View>
//           </View>

//           {/* Confirm Password Input */}
//           <View className="mb-6">
//             <Text className="text-sm font-bold text-gray-700 mb-2">
//               {t("auth.confirmPassword")}
//             </Text>
//             <View className="flex-row items-center bg-white border-2 border-blue-200 rounded-xl px-4 py-3">
//               <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
//               <TextInput
//                 value={confirmPassword}
//                 onChangeText={setConfirmPassword}
//                 placeholder={t("profile.confirmNewPassword")}
//                 placeholderTextColor="#9CA3AF"
//                 secureTextEntry={!showConfirmPassword}
//                 className="flex-1 ml-3 text-base text-gray-900"
//                 editable={!loading}
//               />
//               <TouchableOpacity
//                 onPress={() => setShowConfirmPassword(!showConfirmPassword)}
//               >
//                 <Ionicons
//                   name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
//                   size={20}
//                   color="#6B7280"
//                 />
//               </TouchableOpacity>
//             </View>
//           </View>

//           {/* Update Button */}
//           <TouchableOpacity
//             className={`${
//               loading ? "bg-gray-400" : "bg-[#1A5CFF]"
//             } rounded-xl py-4 items-center`}
//             onPress={handleChangePassword}
//             disabled={loading}
//           >
//             {loading ? (
//               <ActivityIndicator color="white" />
//             ) : (
//               <Text className="text-white font-bold text-base">
//                 {t("common.save")}
//               </Text>
//             )}
//           </TouchableOpacity>
//         </View>

//         {/* Back Link */}
//         <View className="items-center py-8">
//           <TouchableOpacity onPress={() => router.back()}>
//             <Text className="text-blue-600 font-medium text-base">
//               {t("common.back")}
//             </Text>
//           </TouchableOpacity>
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// }
