/**
 * Storage Utilities
 * Handles both SecureStore (for sensitive data) and AsyncStorage (for regular data)
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { STORAGE_KEYS } from "./constants";

/**
 * Secure Storage (for tokens and sensitive data)
 * Falls back to AsyncStorage on web
 */
export const secureStorage = {
  /**
   * Save data securely
   */
  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === "web") {
        await AsyncStorage.setItem(key, value);
      } else {
        await SecureStore.setItemAsync(key, value);
      }
    } catch (error) {
      console.error("Error saving to secure storage:", error);
      throw error;
    }
  },

  /**
   * Get data from secure storage
   */
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === "web") {
        return await AsyncStorage.getItem(key);
      } else {
        return await SecureStore.getItemAsync(key);
      }
    } catch (error) {
      console.error("Error reading from secure storage:", error);
      return null;
    }
  },

  /**
   * Remove data from secure storage
   */
  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === "web") {
        await AsyncStorage.removeItem(key);
      } else {
        await SecureStore.deleteItemAsync(key);
      }
    } catch (error) {
      console.error("Error removing from secure storage:", error);
      throw error;
    }
  },

  /**
   * Clear all secure storage
   */
  async clear(): Promise<void> {
    try {
      const keys = Object.values(STORAGE_KEYS);
      await Promise.all(keys.map((key) => this.removeItem(key)));
    } catch (error) {
      console.error("Error clearing secure storage:", error);
      throw error;
    }
  },
};

/**
 * Regular Storage (for non-sensitive data)
 */
export const storage = {
  /**
   * Save data
   */
  async setItem(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      console.error("Error saving to storage:", error);
      throw error;
    }
  },

  /**
   * Get data
   */
  async getItem<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error("Error reading from storage:", error);
      return null;
    }
  },

  /**
   * Remove data
   */
  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error("Error removing from storage:", error);
      throw error;
    }
  },

  /**
   * Clear all storage
   */
  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error("Error clearing storage:", error);
      throw error;
    }
  },

  /**
   * Get multiple items
   */
  async multiGet<T extends Record<string, any>>(keys: string[]): Promise<T> {
    try {
      const result = await AsyncStorage.multiGet(keys);
      const data: any = {};

      result.forEach(([key, value]) => {
        if (value != null) {
          data[key] = JSON.parse(value);
        }
      });

      return data;
    } catch (error) {
      console.error("Error reading multiple items:", error);
      throw error;
    }
  },

  /**
   * Set multiple items
   */
  async multiSet(items: [string, any][]): Promise<void> {
    try {
      const pairs = items.map(([key, value]) => [key, JSON.stringify(value)]);
      await AsyncStorage.multiSet(pairs as [string, string][]);
    } catch (error) {
      console.error("Error setting multiple items:", error);
      throw error;
    }
  },
};

/**
 * Auth Token Storage
 */
export const tokenStorage = {
  /**
   * Save auth tokens
   */
  async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
    try {
      await Promise.all([
        secureStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken),
        secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken),
      ]);
    } catch (error) {
      console.error("Error saving tokens:", error);
      throw error;
    }
  },

  /**
   * Get access token
   */
  async getAccessToken(): Promise<string | null> {
    try {
      return await secureStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    } catch (error) {
      console.error("Error getting access token:", error);
      return null;
    }
  },

  /**
   * Get refresh token
   */
  async getRefreshToken(): Promise<string | null> {
    try {
      return await secureStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    } catch (error) {
      console.error("Error getting refresh token:", error);
      return null;
    }
  },

  /**
   * Remove all tokens
   */
  async clearTokens(): Promise<void> {
    try {
      await Promise.all([
        secureStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),
        secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
      ]);
    } catch (error) {
      console.error("Error clearing tokens:", error);
      throw error;
    }
  },

  /**
   * Set tokens (alias for saveTokens, compatible with auth.service)
   */
  async set(tokens: {
    accessToken: string;
    refreshToken?: string;
  }): Promise<void> {
    try {
      await Promise.all([
        secureStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
        tokens.refreshToken
          ? secureStorage.setItem(
              STORAGE_KEYS.REFRESH_TOKEN,
              tokens.refreshToken,
            )
          : Promise.resolve(),
      ]);
    } catch (error) {
      console.error("Error saving tokens:", error);
      throw error;
    }
  },

  /**
   * Get tokens (compatible with auth.service)
   */
  async get(): Promise<{
    accessToken: string | null;
    refreshToken: string | null;
  }> {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        secureStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
        secureStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
      ]);
      return { accessToken, refreshToken };
    } catch (error) {
      console.error("Error getting tokens:", error);
      return { accessToken: null, refreshToken: null };
    }
  },

  /**
   * Remove tokens (alias for clearTokens)
   */
  async remove(): Promise<void> {
    return this.clearTokens();
  },
};

/**
 * User Data Storage
 */
export const userStorage = {
  /**
   * Save user data
   */
  async saveUser(user: any): Promise<void> {
    try {
      await storage.setItem(STORAGE_KEYS.USER_DATA, user);
    } catch (error) {
      console.error("Error saving user data:", error);
      throw error;
    }
  },

  /**
   * Get user data
   */
  async getUser<T>(): Promise<T | null> {
    try {
      return await storage.getItem<T>(STORAGE_KEYS.USER_DATA);
    } catch (error) {
      console.error("Error getting user data:", error);
      return null;
    }
  },

  /**
   * Remove user data
   */
  async clearUser(): Promise<void> {
    try {
      await storage.removeItem(STORAGE_KEYS.USER_DATA);
    } catch (error) {
      console.error("Error clearing user data:", error);
      throw error;
    }
  },
};

/**
 * App Settings Storage
 */
export const settingsStorage = {
  /**
   * Save language preference
   */
  async setLanguage(language: string): Promise<void> {
    try {
      await storage.setItem(STORAGE_KEYS.LANGUAGE, language);
    } catch (error) {
      console.error("Error saving language:", error);
      throw error;
    }
  },

  /**
   * Get language preference
   */
  async getLanguage(): Promise<string | null> {
    try {
      return await storage.getItem<string>(STORAGE_KEYS.LANGUAGE);
    } catch (error) {
      console.error("Error getting language:", error);
      return null;
    }
  },

  /**
   * Save notification preferences
   */
  async setNotificationPreferences(prefs: any): Promise<void> {
    try {
      await storage.setItem(STORAGE_KEYS.NOTIFICATION_PREFS, prefs);
    } catch (error) {
      console.error("Error saving notification preferences:", error);
      throw error;
    }
  },

  /**
   * Get notification preferences
   */
  async getNotificationPreferences<T>(): Promise<T | null> {
    try {
      return await storage.getItem<T>(STORAGE_KEYS.NOTIFICATION_PREFS);
    } catch (error) {
      console.error("Error getting notification preferences:", error);
      return null;
    }
  },
};
