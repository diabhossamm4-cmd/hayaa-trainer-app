/**
 * Axios Client with Interceptors
 * Handles authentication, language, and error responses
 */

import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import i18n from "../locales/i18n.config";
import { tokenStorage, userStorage } from "../utils/storage";

// API Base URL - Update with your actual backend URL
// Uses environment variable or fallback to production URL
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

/**
 * API Configuration & Endpoints (merged from config/api.config.ts)
 */
export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  TIMEOUT: 30000,
  DEFAULT_HEADERS: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
};

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/login",
    PROFILE: "/profile",
    EDIT_PROFILE: "/edit/profile",
    TRAINER_REGISTER: "/tranier/register", // backend typo
    FORGOT_PASSWORD: "/reset/password/email",
    RESET_PASSWORD: "/reset/password",
    UPDATE_PASSWORD: "/update/password",
  },
  TRAINER_PROFILE: {
    GET: "/trainer/profile",
    UPDATE: "/trainer/profile",
  },

  TRAINER_SESSIONS: {
    LIST: "/trainer/sessions",
    TODAY: "/trainer/today/sessions",
    UPCOMING: "/trainer/up-coming/sessions",
    SHOW: (id: string) => `/trainer/session/${id}`,
  },
  TRAINER_REQUESTS: {
    LIST: "/trainer/requests",
    SHOW: (id: string) => `/trainer/requests/${id}`,
    CREATE: "/trainer/requests",
    UPDATE: (id: string) => `/trainer/requests/${id}`,
    DELETE: (id: string) => `/trainer/requests/${id}`,
  },
  TRAINER_AVAILABILITY: {
    LIST: "/trainer/availability",
    CREATE: "/trainer/availability",
    SHOW: (id: string) => `/trainer/availability/${id}`,
  },
  NOTIFICATIONS: {
    LIST: "/notifications",
    READ: (id: string) => `/notifications/${id}/read`,
  },
  FCM: {
    STORE: "/device/fcm-token",
    DELETE: "/device/fcm-token",
  },
  ATTENDANCE: {
    CHECK_IN: "/trainer/attendances/check-in",
    CHECK_OUT: "/trainer/attendances/check-out",
    // Note: no dedicated GET /attendance list endpoint in the API
    HISTORY: "/attendance",
    CREATE: "/attendance",
    UPDATE: (id: string | number) => `/attendance/${id}`,
    SHOW: (id: string | number) => `/attendance/${id}`,
    CANCEL: (id: string | number) => `/attendance/${id}/cancel`,
    LIVE_DASHBOARD: "/admin/attendance/live/dashboared",
  },
};

// Token cache to avoid reading SecureStore on every request
let cachedAccessToken: string | null = null;

export const updateCachedToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const clearCachedToken = () => {
  cachedAccessToken = null;
};

/**
 * Create Axios instance
 */

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * Request Interceptor
 * Attaches Authorization token and Accept-Language header
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      console.log(config.method, config.url, config);
      // Get current language
      const language = i18n.language || "en";
      config.headers["Accept-Language"] = language;

      // Use cached token, only read from SecureStore if cache is empty
      if (!cachedAccessToken) {
        cachedAccessToken = await tokenStorage.getAccessToken();
      }

      if (cachedAccessToken) {
        config.headers["Authorization"] = `Bearer ${cachedAccessToken}`;
      }
      if (config.url?.includes("login")) {
        config.headers["Authorization"] = ``;
      }

      // Only set Content-Type to JSON if not already set to something else (e.g. multipart/form-data)
      if (
        !config.headers["Content-Type"] ||
        config.headers["Content-Type"] === "application/json"
      ) {
        config.headers["Content-Type"] = "application/json";
      }

      return config;
    } catch (error) {
      console.error("Request interceptor error:", error);
      return config;
    }
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Track if refresh is in progress to prevent multiple refresh attempts
let isRefreshing = false;
let failedQueue: {
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Response Interceptor
 * Returns response.data directly and handles errors with token refresh
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Return only the data from successful responses
    //    console.log("Response:", response.config.method, response.config.url, response);
    return response.data;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Handle 401 Unauthorized - Token expired or invalid
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      const responseData: any = error.response?.data;
      const errorMsg = responseData?.message || "";

      // Don't refresh/logout if it's a "pending approval" error
      const isPendingAccount =
        errorMsg.toLowerCase().includes("pending") ||
        errorMsg.toLowerCase().includes("waiting") ||
        errorMsg.toLowerCase().includes("approval");

      // Skip refresh for login endpoint
      const isLoginRequest = originalRequest?.url?.includes("/login");

      if (!isPendingAccount && !isLoginRequest) {
        // If already refreshing, queue this request
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              if (originalRequest.headers) {
                originalRequest.headers["Authorization"] = `Bearer ${token}`;
              }
              return apiClient(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          // Attempt to refresh token
          const refreshToken = await tokenStorage.getRefreshToken();

          if (refreshToken) {
            // Try to refresh the token - POST /refresh with Bearer token
            const response = await axios.post(
              `${API_BASE_URL}/refresh`,
              {},
              {
                headers: {
                  Authorization: `Bearer ${refreshToken}`,
                  "Content-Type": "application/json",
                },
              },
            );

            const newToken = response.data?.data?.token || response.data?.token;
            const newUser = response.data?.data?.user;

            if (newToken) {
              // Save new token
              await tokenStorage.saveTokens(newToken, refreshToken);
              updateCachedToken(newToken);

              // Save updated user if returned
              if (newUser) {
                await userStorage.saveUser(newUser);
              }

              // Update header for original request
              if (originalRequest.headers) {
                originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
              }

              // Process queued requests
              processQueue(null, newToken);

              // Retry original request
              return apiClient(originalRequest);
            }
          }

          // No refresh token or refresh failed - logout user
          throw new Error("Token refresh failed");
        } catch (refreshError) {
          processQueue(refreshError, null);

          // Clear tokens and redirect to login
          await tokenStorage.clearTokens();
          clearCachedToken();

          // Import router dynamically to avoid circular dependency
          const { router } = await import("expo-router");
          router.replace("/(auth)/login");

          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }
    }

    // Handle error responses
    const errorMessage = getErrorMessage(error);

    return Promise.reject({
      message: errorMessage,
      status: error.response?.status,
      data: error.response?.data,
    });
  },
);

/**
 * Extract user-friendly error message from error response
 */
function getErrorMessage(error: AxiosError): string {
  if (error.response) {
    // Server responded with error status
    const data: any = error.response.data;

    // Handle Laravel-style validation errors (object with field arrays)
    if (
      data?.errors &&
      typeof data.errors === "object" &&
      !Array.isArray(data.errors)
    ) {
      const errorMessages: string[] = [];
      for (const field in data.errors) {
        if (Array.isArray(data.errors[field])) {
          errorMessages.push(...data.errors[field]);
        }
      }
      if (errorMessages.length > 0) {
        return errorMessages.join("\n");
      }
    }

    if (data?.errors && Array.isArray(data.errors)) {
      return data.errors.join(", ");
    }

    if (data?.message) {
      return data.message;
    }

    // Default messages based on status code
    switch (error.response.status) {
      case 400:
        return "Invalid request. Please check your input.";
      case 401:
        return "Authentication failed. Please login again.";
      case 403:
        return "You do not have permission to perform this action.";
      case 404:
        return "Resource not found.";
      case 422:
        return "Validation error. Please check your input.";
      case 500:
        return "Server error. Please try again later.";
      case 503:
        return "Service temporarily unavailable. Please try again later.";
      default:
        return `Request failed with status ${error.response.status}`;
    }
  } else {
    // Something else happened
    return error.message || "An unexpected error occurred.";
  }
}

/**
 * Upload file helper (for multipart/form-data)
 * Note: Content-Type is automatically set by Axios with the correct boundary
 */
export const uploadFile = async (url: string, formData: FormData) => {
  return apiClient.post(url, formData);
};

export default apiClient;
