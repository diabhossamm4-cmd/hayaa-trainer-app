/**
 * Edit Profile Screen (placeholder)
 */
import { View, Text } from "react-native";

export default function EditProfileScreen() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Edit Profile - Coming Soon</Text>
    </View>
  );
}

// /**
//  * Edit Profile Screen
//  * Edit user profile information
//  */

// import { useState } from 'react';
// import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useTranslation } from 'react-i18next';
// import { useRouter } from 'expo-router';
// import * as ImagePicker from 'expo-image-picker';
// import { useAppSelector, useAppDispatch } from '../src/store/hooks';
// import { selectUser, setUser, uploadProfilePicture } from '../src/store/slices/authSlice';

// export default function EditProfileScreen() {
//   const { t } = useTranslation();
//   const router = useRouter();
//   const dispatch = useAppDispatch();
//   const user = useAppSelector(selectUser);

//   // Form state
//   const [name, setName] = useState(user?.name || '');
//   const [email, setEmail] = useState(user?.email || '');
//   const [phone, setPhone] = useState(user?.phone || '');
//   const [isLoading, setIsLoading] = useState(false);
//   const [uploadingPicture, setUploadingPicture] = useState(false);

//   // Handle upload profile picture
//   const handleUploadProfilePicture = async () => {
//     try {
//       const result = await ImagePicker.launchImageLibraryAsync({
//         mediaTypes: ImagePicker.MediaTypeOptions.Images,
//         allowsEditing: true,
//         aspect: [1, 1],
//         quality: 0.8,
//       });

//       if (!result.canceled) {
//         setUploadingPicture(true);

//         const formData = new FormData();
//         formData.append('file', {
//           uri: result.assets[0].uri,
//           type: 'image/jpeg',
//           name: 'profile.jpg',
//         } as any);

//         await dispatch(uploadProfilePicture(formData)).unwrap();
//         Alert.alert(t('common.success'), t('profile.pictureUpdated'));
//       }
//     } catch (error) {
//       Alert.alert(t('common.error'), t('profile.pictureUploadFailed'));
//     } finally {
//       setUploadingPicture(false);
//     }
//   };

//   // Handle save
//   const handleSave = async () => {
//     if (!name.trim()) {
//       Alert.alert(t('common.error'), t('validation.required'));
//       return;
//     }

//     setIsLoading(true);

//     try {
//       // Simulate API call
//       await new Promise((resolve) => setTimeout(resolve, 1500));

//       // Update user in Redux store
//       if (user) {
//         dispatch(setUser({
//           ...user,
//           name,
//           phone,
//         }));
//       }

//       Alert.alert(
//         t('common.success'),
//         t('profile.updateSuccess'),
//         [
//           {
//             text: t('common.done'),
//             onPress: () => router.back(),
//           },
//         ]
//       );
//     } catch (error: any) {
//       Alert.alert(t('common.error'), error.message || t('errors.unknown'));
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   return (
//     <SafeAreaView className="flex-1 bg-white">
//       <ScrollView className="flex-1">
//         {/* Header */}
//         <View className="px-6 py-4 border-b border-gray-200">
//           <TouchableOpacity onPress={() => router.back()} className="mb-2">
//             <Text className="text-blue-600 text-base">← {t('common.back')}</Text>
//           </TouchableOpacity>
//           <Text className="text-2xl font-bold text-gray-900">
//             {t('profile.editDetails')}
//           </Text>
//         </View>

//         {/* Avatar Section */}
//         <View className="items-center py-8">
//           <View className="relative">
//             <View className="w-32 h-32 rounded-full border-4 border-blue-500 overflow-hidden bg-blue-500">
//               {user?.profileImage ? (
//                 <Image
//                   source={{ uri: user.profileImage }}
//                   className="w-full h-full"
//                 />
//               ) : (
//                 <View className="w-full h-full items-center justify-center">
//                   <Text className="text-5xl text-white font-bold">
//                     {name?.charAt(0) || 'M'}
//                   </Text>
//                 </View>
//               )}
//             </View>

//             {/* Upload Picture Button */}
//             <TouchableOpacity
//               className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-3 border-2 border-white"
//               onPress={handleUploadProfilePicture}
//               disabled={uploadingPicture}
//             >
//               {uploadingPicture ? (
//                 <ActivityIndicator color="white" size="small" />
//               ) : (
//                 <Text className="text-lg">📷</Text>
//               )}
//             </TouchableOpacity>
//           </View>
//           <Text className="text-sm text-gray-500 mt-4">{t('profile.changeAvatar')}</Text>
//         </View>

//         {/* Form */}
//         <View className="px-6">
//           {/* Name */}
//           <View className="mb-6">
//             <Text className="text-sm font-medium text-gray-700 mb-2">
//               {t('profile.name')}
//             </Text>
//             <TextInput
//               className="border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900"
//               placeholder={t('auth.fullNamePlaceholder')}
//               value={name}
//               onChangeText={setName}
//               editable={!isLoading}
//             />
//           </View>

//           {/* Email */}
//           <View className="mb-6">
//             <Text className="text-sm font-medium text-gray-700 mb-2">
//               {t('profile.email')}
//             </Text>
//             <TextInput
//               className="border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900 bg-gray-50"
//               placeholder="email@example.com"
//               value={email}
//               onChangeText={setEmail}
//               keyboardType="email-address"
//               autoCapitalize="none"
//               editable={false}
//             />
//             <Text className="text-xs text-gray-500 mt-1">
//               {t('profile.emailNotEditable')}
//             </Text>
//           </View>

//           {/* Phone */}
//           <View className="mb-6">
//             <Text className="text-sm font-medium text-gray-700 mb-2">
//               {t('profile.phone')}
//             </Text>
//             <TextInput
//               className="border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900"
//               placeholder="05XXXXXXXX"
//               value={phone}
//               onChangeText={setPhone}
//               keyboardType="phone-pad"
//               editable={!isLoading}
//             />
//           </View>

//           {/* Save Button */}
//           <TouchableOpacity
//             className={`${
//               isLoading || !name.trim() ? 'bg-gray-400' : 'bg-blue-600'
//             } rounded-xl py-4 items-center mb-8`}
//             onPress={handleSave}
//             disabled={isLoading || !name.trim()}
//           >
//             {isLoading ? (
//               <ActivityIndicator color="white" />
//             ) : (
//               <Text className="text-white font-bold text-base">
//                 {t('common.save')}
//               </Text>
//             )}
//           </TouchableOpacity>
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// }
