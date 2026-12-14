/**
 * useLocation Hook - Enhanced GPS & Location Hook
 * With proper permission handling for iOS/Android
 */

import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { Alert, Linking, Platform } from "react-native";
import type { Coordinates } from "../store/types";
import { GEOFENCE_CONFIG } from "../utils/constants";

export type PermissionStatus =
  | "undetermined"
  | "granted"
  | "denied"
  | "restricted";
export type LocationAccuracy = "high" | "medium" | "low" | "unknown";

interface LocationState {
  location: Coordinates | null;
  isLoading: boolean;
  error: string | null;
  permissionStatus: PermissionStatus;
  accuracy: LocationAccuracy;
  isServicesEnabled: boolean;
}

export const useLocation = () => {
  const [state, setState] = useState<LocationState>({
    location: null,
    isLoading: false,
    error: null,
    permissionStatus: "undetermined",
    accuracy: "unknown",
    isServicesEnabled: true,
  });

  /**
   * Check if location services are enabled on the device
   */
  const checkLocationServices = useCallback(async (): Promise<boolean> => {
    try {
      const isEnabled = await Location.hasServicesEnabledAsync();
      setState((prev) => ({ ...prev, isServicesEnabled: isEnabled }));

      if (!isEnabled) {
        Alert.alert(
          "خدمات الموقع معطلة",
          "يرجى تفعيل خدمات الموقع في إعدادات الجهاز لتتمكن من تسجيل الحضور",
          [
            { text: "إلغاء", style: "cancel" },
            {
              text: "فتح الإعدادات",
              onPress: () => {
                if (Platform.OS === "ios") {
                  Linking.openURL("app-settings:");
                } else {
                  Linking.openSettings();
                }
              },
            },
          ],
        );
      }

      return isEnabled;
    } catch (error) {
      console.error("Error checking location services:", error);
      return false;
    }
  }, []);

  /**
   * Request location permission with proper handling
   */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      // First check if services are enabled
      const servicesEnabled = await checkLocationServices();
      if (!servicesEnabled) {
        return false;
      }

      // Check current permission status
      let { status } = await Location.getForegroundPermissionsAsync();

      if (status === "undetermined") {
        // Request permission
        const result = await Location.requestForegroundPermissionsAsync();
        status = result.status;
      }

      setState((prev) => ({
        ...prev,
        permissionStatus: status as PermissionStatus,
      }));

      if (status === "denied") {
        Alert.alert(
          "صلاحية الموقع مطلوبة",
          "يجب السماح بالوصول إلى الموقع لتتمكن من تسجيل الحضور. يرجى تفعيل الصلاحية من الإعدادات.",
          [
            { text: "إلغاء", style: "cancel" },
            {
              text: "فتح الإعدادات",
              onPress: () => Linking.openSettings(),
            },
          ],
        );
        setState((prev) => ({
          ...prev,
          error: "صلاحية الموقع مرفوضة",
        }));
        return false;
      }

      if (status !== "granted") {
        setState((prev) => ({
          ...prev,
          error: "يجب السماح بالوصول إلى الموقع",
        }));
        return false;
      }

      return true;
    } catch (err: any) {
      const errorMsg = err.message || "فشل طلب صلاحية الموقع";
      setState((prev) => ({ ...prev, error: errorMsg }));
      return false;
    }
  }, [checkLocationServices]);

  /**
   * Get current location with accuracy validation
   */
  const getCurrentLocation = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // Check permission first
      const hasPermission = await requestPermission();
      if (!hasPermission) {
        return { success: false, error: "صلاحية الموقع غير متاحة" };
      }

      // Get location with high accuracy
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 5000,
        distanceInterval: 0,
      });

      const coords: Coordinates = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
      };

      // Determine accuracy level
      let accuracyLevel: LocationAccuracy = "unknown";
      if (coords.accuracy !== undefined) {
        if (coords.accuracy <= 10) {
          accuracyLevel = "high";
        } else if (coords.accuracy <= 50) {
          accuracyLevel = "medium";
        } else {
          accuracyLevel = "low";
        }
      }

      setState((prev) => ({
        ...prev,
        location: coords,
        accuracy: accuracyLevel,
        isLoading: false,
        error: null,
      }));

      // Warn if accuracy is low
      if (accuracyLevel === "low" && coords.accuracy) {
        Alert.alert(
          "دقة GPS منخفضة",
          `دقة الموقع الحالية: ${Math.round(coords.accuracy)} متر.\nقد يفشل تسجيل الحضور. هل تريد المحاولة بالإدخال اليدوي؟`,
          [
            { text: "حاول مرة أخرى", onPress: () => getCurrentLocation() },
            { text: "إدخال يدوي", style: "default" },
          ],
        );
      }

      return { success: true, location: coords };
    } catch (err: any) {
      let errorMessage = "فشل الحصول على الموقع";

      // Handle specific errors
      if (err.code === "E_LOCATION_TIMEOUT") {
        errorMessage = "انتهت مهلة الحصول على الموقع. حاول مرة أخرى.";
      } else if (err.code === "E_LOCATION_UNAVAILABLE") {
        errorMessage = "خدمة الموقع غير متاحة حالياً.";
      } else if (err.message) {
        errorMessage = err.message;
      }

      setState((prev) => ({
        ...prev,
        error: errorMessage,
        isLoading: false,
      }));

      return { success: false, error: errorMessage };
    }
  }, [requestPermission]);

  /**
   * Validate if current location is within geofence
   */
  const validateLocation = useCallback(
    async (
      targetLocation: Coordinates,
      radius: number = GEOFENCE_CONFIG.DEFAULT_RADIUS,
    ) => {
      if (!state.location) {
        const result = await getCurrentLocation();
        if (!result.success || !result.location) {
          return {
            isValid: false,
            distance: 0,
            error: "فشل الحصول على الموقع",
          };
        }
      }

     try {
        const distance = calculateDistance(state.location!, targetLocation);
        const isValid = distance <= radius;

        if (!isValid) {
          setState((prev) => ({
            ...prev,
            error: `أنت خارج نطاق الموقع المحدد (المسافة: ${Math.round(distance)}م)`,
          }));
        }

        return { isValid, distance: Math.round(distance), error: null };
      } catch (err: any) {
        const errorMessage = err.message || "فشل التحقق من الموقع";
        setState((prev) => ({ ...prev, error: errorMessage }));
        return { isValid: false, distance: 0, error: errorMessage };
      }
    },
    [state.location, getCurrentLocation],
  );

  /**
   * Calculate distance between two coordinates
   */
  const calculateDistance = useCallback(
    (coord1: Coordinates, coord2: Coordinates) => {
      const R = 6371e3;
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      const φ1 = toRad(coord1.latitude);
      const φ2 = toRad(coord2.latitude);
      const Δφ = toRad(coord2.latitude - coord1.latitude);
      const Δλ = toRad(coord2.longitude - coord1.longitude);
      const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    },
    [],
  );

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  /**
   * Check permission status on mount
   */
  useEffect(() => {
    const checkInitialStatus = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        const isEnabled = await Location.hasServicesEnabledAsync();

        setState((prev) => ({
          ...prev,
          permissionStatus: status as PermissionStatus,
          isServicesEnabled: isEnabled,
        }));
      } catch (error) {
        console.error("Error checking initial location status:", error);
      }
    };

    checkInitialStatus();
  }, []);

  return {
    // State
    location: state.location,
    isLoading: state.isLoading,
    error: state.error,
    permissionStatus: state.permissionStatus,
    accuracy: state.accuracy,
    isServicesEnabled: state.isServicesEnabled,

    // Actions
    requestPermission,
    getCurrentLocation,
    validateLocation,
    calculateDistance,
    clearError,
    checkLocationServices,
  };
};
