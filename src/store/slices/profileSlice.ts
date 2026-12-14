/**
 * Profile Slice - Trainer Profile State Management
 */

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import type { ProfileState, TrainerProfile, UpdateProfileData, NotificationPreferences, User } from '../../store/types';
import { apiClient } from '../../api/apiClient';
import { API_ENDPOINTS } from '../../api/apiClient';
import { settingsStorage } from '../../utils/storage';

// Initial state
const initialState: ProfileState = {
  profile: null,
  notificationPreferences: {
    sessionReminders: true,
    changeRequests: true,
    newMessages: true,
    performanceUpdates: true,
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: true,
  },
  isLoading: false,
  error: null,
};

/**
 * Async Thunks (Actions)
 */

// Fetch profile
export const fetchProfile = createAsyncThunk(
  'profile/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.get(API_ENDPOINTS.AUTH.PROFILE);
      const user = response?.data as User || response;
      const profile: TrainerProfile = {
        id: user.id,
        email: user.email,
        name: typeof user.name === "string" ? user.name : user.name?.ar || user.name?.en || "",
        phone: user.phone || "",
        avatar: user.avatar || user.image || user.profileImage || "",
        role: user.role || "trainer",
        status: user.status || "active",
        createdAt: user.created_at || user.createdAt || new Date().toISOString(),
        updatedAt: user.updated_at || new Date().toISOString(),
      };
      return profile;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل الملف الشخصي');
    }
  }
);

// Update profile
export const updateProfile = createAsyncThunk(
  'profile/updateProfile',
  async (data: UpdateProfileData, { rejectWithValue }) => {
    try {
      const payload: any = {};

      if (data.name) {
        if (typeof data.name === "string") {
          payload.name = { ar: data.name, en: data.name };
        } else {
          payload.name = {
            ar: (data.name as any).ar || "",
            en: (data.name as any).en || "",
          };
        }
      }
      if (data.phone) payload.phone = data.phone;
      if (data.email) payload.email = data.email;
      if (data.avatar) payload.image = data.avatar; // send as-is (expected to be base64/URL)

      const response: any = await apiClient.post(
        API_ENDPOINTS.AUTH.EDIT_PROFILE,
        payload,
      );
      const user = response?.data as User || response;
      const profile: TrainerProfile = {
        id: user.id,
        email: user.email,
        name: typeof user.name === "string" ? user.name : user.name?.ar || user.name?.en || "",
        phone: user.phone || "",
        avatar: user.avatar || user.image || user.profileImage || "",
        role: user.role || "trainer",
        status: user.status || "active",
        createdAt: user.created_at || user.createdAt || new Date().toISOString(),
        updatedAt: user.updated_at || new Date().toISOString(),
      };
      return profile;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحديث الملف الشخصي');
    }
  }
);

// Upload avatar
export const uploadAvatar = createAsyncThunk(
  'profile/uploadAvatar',
  async (imageUri: string, { rejectWithValue }) => {
    try {
      if (!imageUri) throw new Error("يجب اختيار صورة");
      const response: any = await apiClient.post(
        API_ENDPOINTS.AUTH.EDIT_PROFILE,
        { image: imageUri },
      );
      return response?.data?.avatar || response?.data?.image || imageUri;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل رفع الصورة الشخصية');
    }
  }
);

// Update notification preferences
export const updateNotificationPreferences = createAsyncThunk(
  'profile/updateNotificationPreferences',
  async (preferences: NotificationPreferences, { rejectWithValue }) => {
    try {
      await settingsStorage.setNotificationPreferences(preferences);
      return preferences;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحديث إعدادات الإشعارات');
    }
  }
);

// Fetch notification preferences
export const fetchNotificationPreferences = createAsyncThunk(
  'profile/fetchNotificationPreferences',
  async (_, { rejectWithValue }) => {
    try {
      const stored = await settingsStorage.getNotificationPreferences<NotificationPreferences>();
      if (stored) return stored;
      return {
        sessionReminders: true,
        changeRequests: true,
        newMessages: true,
        performanceUpdates: true,
        emailNotifications: true,
        smsNotifications: true,
        pushNotifications: true,
      } as NotificationPreferences;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل إعدادات الإشعارات');
    }
  }
);

/**
 * Profile Slice
 */
const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    // Clear error
    clearError: (state) => {
      state.error = null;
    },
    // Set profile
    setProfile: (state, action: PayloadAction<TrainerProfile>) => {
      state.profile = action.payload;
    },
    // Clear profile
    clearProfile: (state) => {
      state.profile = null;
      state.notificationPreferences = initialState.notificationPreferences;
      state.error = null;
    },
    // Update notification preferences locally (optimistic update)
    setNotificationPreferences: (state, action: PayloadAction<NotificationPreferences>) => {
      state.notificationPreferences = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Fetch profile
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update profile
    builder
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Upload avatar
    builder
      .addCase(uploadAvatar.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(uploadAvatar.fulfilled, (state, action) => {
        state.isLoading = false;
        if (state.profile) {
          state.profile.avatar = action.payload;
        }
        state.error = null;
      })
      .addCase(uploadAvatar.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update notification preferences
    builder
      .addCase(updateNotificationPreferences.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateNotificationPreferences.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notificationPreferences = action.payload;
        state.error = null;
      })
      .addCase(updateNotificationPreferences.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch notification preferences
    builder
      .addCase(fetchNotificationPreferences.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchNotificationPreferences.fulfilled, (state, action) => {
        state.notificationPreferences = action.payload;
        state.error = null;
      })
      .addCase(fetchNotificationPreferences.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

// Export actions
export const { clearError, setProfile, clearProfile, setNotificationPreferences } = profileSlice.actions;

// Export reducer
export default profileSlice.reducer;

// Selectors
export const selectProfile = (state: { profile: ProfileState }) => state.profile.profile;
export const selectNotificationPreferences = (state: { profile: ProfileState }) => state.profile.notificationPreferences;
export const selectProfileLoading = (state: { profile: ProfileState }) => state.profile.isLoading;
export const selectProfileError = (state: { profile: ProfileState }) => state.profile.error;
