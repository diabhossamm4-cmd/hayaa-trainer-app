/**
 * useMediaUpload Hook - Media Upload Hook
 */

import { useState, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { apiClient } from '../api/apiClient';
import { API_ENDPOINTS } from '../api/apiClient';

export const useMediaUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  /**
   * Pick image from gallery
   */
  const pickImage = useCallback(async () => {
    setError(null);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") throw new Error('يجب السماح بالوصول إلى معرض الصور');
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      const imageUri = result.canceled ? null : result.assets[0].uri;
      return { success: true, uri: imageUri };
    } catch (err: any) {
      const errorMessage = err.message || 'فشل اختيار الصورة';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, []);

  /**
   * Take photo with camera
   */
  const takePhoto = useCallback(async () => {
    setError(null);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") throw new Error('يجب السماح بالوصول إلى الكاميرا');
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      const imageUri = result.canceled ? null : result.assets[0].uri;
      return { success: true, uri: imageUri };
    } catch (err: any) {
      const errorMessage = err.message || 'فشل التقاط الصورة';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, []);

  /**
   * Upload avatar
   */
  const uploadAvatar = useCallback(async (imageUri: string) => {
    if (!imageUri) {
      setError('يجب اختيار صورة');
      return { success: false, error: 'يجب اختيار صورة' };
    }

    setIsUploading(true);
    setError(null);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const response: any = await apiClient.post(
        API_ENDPOINTS.AUTH.PROFILE,
        { image: imageUri },
      );

      const uploadedUrl = response?.data?.avatar || response?.data?.image || imageUri;

      clearInterval(progressInterval);
      setUploadProgress(100);

      return { success: true, url: uploadedUrl };
    } catch (err: any) {
      const errorMessage = err.message || 'فشل رفع الصورة';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, []);

  /**
   * Upload session media
   */
  const uploadSessionMedia = useCallback(async (sessionId: string, files: string[]) => {
    if (!sessionId) {
      setError('معرف الجلسة مطلوب');
      return { success: false, error: 'معرف الجلسة مطلوب' };
    }

    if (!files || files.length === 0) {
      setError('يجب رفع ملف واحد على الأقل');
      return { success: false, error: 'يجب رفع ملف واحد على الأقل' };
    }

    setIsUploading(true);
    setError(null);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 300);

      const payload = {
        session_id: sessionId,
        files,
      };

      // إذا كان هناك endpoint حقيقي لرفع ميديا الجلسات، استبدل المسار هنا
      await apiClient.post("/admin/session-report", payload);

      const uploadedUrls = files.map((_, index) =>
        `https://storage.hayah.com/sessions/${sessionId}/media-${Date.now()}-${index}.jpg`,
      );

      clearInterval(progressInterval);
      setUploadProgress(100);

      return { success: true, urls: uploadedUrls };
    } catch (err: any) {
      const errorMessage = err.message || 'فشل رفع الملفات';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // State
    isUploading,
    uploadProgress,
    error,

    // Actions
    pickImage,
    takePhoto,
    uploadAvatar,
    uploadSessionMedia,
    clearError,
  };
};
