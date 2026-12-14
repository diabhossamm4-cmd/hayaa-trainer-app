/**
 * Privacy Policy Screen
 * Shows the app's privacy policy
 */

import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

export default function PrivacyPolicyScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="px-6 py-4 border-b border-gray-200">
          <TouchableOpacity onPress={() => router.back()} className="mb-2">
            <Text className="text-blue-600 text-base">← {t('common.back')}</Text>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">
            {t('profile.privacyPolicy')}
          </Text>
        </View>

        {/* Privacy Policy Content */}
        <View className="px-6 py-6">
          {/* Introduction */}
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-900 mb-3">
              Introduction
            </Text>
            <Text className="text-base text-gray-700 leading-6">
              Welcome to HAYAH Academy. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you about how we look after your personal data and tell you about your privacy rights.
            </Text>
          </View>

          {/* Data We Collect */}
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-900 mb-3">
              Data We Collect
            </Text>
            <Text className="text-base text-gray-700 leading-6 mb-2">
              We may collect, use, store and transfer different kinds of personal data about you:
            </Text>
            <View className="ml-4">
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Identity Data (name, username)
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Contact Data (email address, phone number)
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Location Data (for check-in functionality)
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Usage Data (how you use our app)
              </Text>
            </View>
          </View>

          {/* How We Use Your Data */}
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-900 mb-3">
              How We Use Your Data
            </Text>
            <Text className="text-base text-gray-700 leading-6 mb-2">
              We use your personal data for the following purposes:
            </Text>
            <View className="ml-4">
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • To register you as a trainer
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • To manage your account and sessions
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • To verify attendance through location services
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • To communicate with you about your sessions
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • To improve our services
              </Text>
            </View>
          </View>

          {/* Data Security */}
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-900 mb-3">
              Data Security
            </Text>
            <Text className="text-base text-gray-700 leading-6">
              We have implemented appropriate security measures to prevent your personal data from being accidentally lost, used, or accessed in an unauthorized way. We limit access to your personal data to those employees and partners who have a business need to know.
            </Text>
          </View>

          {/* Your Rights */}
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-900 mb-3">
              Your Rights
            </Text>
            <Text className="text-base text-gray-700 leading-6 mb-2">
              You have the right to:
            </Text>
            <View className="ml-4">
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Request access to your personal data
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Request correction of your personal data
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Request deletion of your personal data
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Object to processing of your personal data
              </Text>
              <Text className="text-base text-gray-700 leading-6 mb-1">
                • Request transfer of your personal data
              </Text>
            </View>
          </View>

          {/* Contact Us */}
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-900 mb-3">
              Contact Us
            </Text>
            <Text className="text-base text-gray-700 leading-6">
              If you have any questions about this privacy policy or our privacy practices, please contact us at:
            </Text>
            <Text className="text-base text-blue-600 leading-6 mt-2">
              privacy@hayahacademy.com
            </Text>
          </View>

          {/* Last Updated */}
          <View className="mb-6">
            <Text className="text-sm text-gray-500 italic">
              Last updated: January 2026
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
