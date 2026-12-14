/**
 * Auth Slice - Authentication State Management
 */

import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { clearCachedToken, updateCachedToken, apiClient } from "../../api/apiClient";
import { API_ENDPOINTS } from "../../api/apiClient";
import type {
  AuthState,
  ForgotPasswordData,
  LegacyResetPasswordData,
  LoginCredentials,
  ResetPasswordData,
  User,
} from "../../store/types";
import { tokenStorage, userStorage } from "../../utils/storage";

// Initial state
const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

/**
 * Local API helpers (replaces auth.service)
 */
const loginApi = async (credentials: LoginCredentials) => {
  const response: any = await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, {
    email: credentials.email,
    password: credentials.password,
  });
  const data = response.data || response;
  return {
    user: data.user,
    tokens: {
      accessToken: data.token,
      refreshToken: data.token,
    },
  };
};


const forgotPasswordApi = async (data: ForgotPasswordData) => {
  await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
    email: data.email,
  });
};

const resetPasswordApi = async (data: ResetPasswordData | LegacyResetPasswordData) => {
  if ("token" in data) {
    await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      token: data.token,
      password: data.password,
      password_confirmation: data.password_confirmation,
    });
  } else {
    await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      token: data.code,
      password: data.newPassword,
      password_confirmation: data.newPassword,
    });
  }
};

const getProfileApi = async () => {
  const response: any = await apiClient.get(API_ENDPOINTS.AUTH.PROFILE);
  const user = response?.data?.user ?? response?.user ?? response?.data ?? response;
  if (!user || !user.id) throw new Error("Invalid profile response");
  return user as User;
};

const updateProfileApi = async (data: { name?: { ar?: string; en?: string }; image?: any }) => {
  const response: any = await apiClient.post(API_ENDPOINTS.AUTH.EDIT_PROFILE, {
    name: { ar: data.name?.ar || "", en: data.name?.en || "" },
  });
  const user = response?.data ?? response?.user ?? response;
  if (!user || !user.id) throw new Error("Invalid update response");
  return user as User;
};

const uploadProfilePictureApi = async (_imageUri: string, currentName: string) => {
  // TODO: API does not support image upload via JSON.
  // The endpoint POST /edit/profile requires multipart/form-data with a binary file.
  // Please fix the API or provide a dedicated image upload endpoint.
  // Tracked in bug report sent to backend team.
  const response: any = await apiClient.post(API_ENDPOINTS.AUTH.EDIT_PROFILE, {
    name: { ar: currentName, en: currentName },
  });
  const user = response?.data ?? response?.user ?? response;
  if (!user || !user.id) throw new Error("Invalid upload response");
  return user as User;
};

const changePasswordApi = async (data: {
  oldPassword: string;
  newPassword: string;
}) => {
  await apiClient.post(
    API_ENDPOINTS.AUTH.UPDATE_PASSWORD,
    {
      current_password: data.oldPassword,
      new_password: data.newPassword,
      new_password_confirmation: data.newPassword,
    },
    { headers: { "Content-Type": "application/json" } },
  );
};

/**
 * Async Thunks (Actions)
 */

// Login
export const login = createAsyncThunk(
  "auth/login",
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const response = await loginApi(credentials);

      // Check that the user is a trainer
      if (!response.user?.isTrainer) {
        return rejectWithValue("غير مصرح لك بالدخول. هذا التطبيق مخصص للمدربين فقط.");
      }

      // Update cached token for immediate use
      updateCachedToken(response.tokens.accessToken);
      // Save token to SecureStore (persistent across app restarts)
      await tokenStorage.saveTokens(response.tokens.accessToken, response.tokens.accessToken);
      // Save user to storage
      await userStorage.saveUser(response.user);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تسجيل الدخول");
    }
  },
);

// Logout
export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      // Clear cached token
      clearCachedToken();
      // Clear user data
      await userStorage.clearUser();
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تسجيل الخروج");
    }
  },
);


// Forgot Password
export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async (data: ForgotPasswordData, { rejectWithValue }) => {
    try {
      await forgotPasswordApi(data);
    } catch (error: any) {
      return rejectWithValue(
        error.message || "فشل إرسال رابط استعادة كلمة المرور",
      );
    }
  },
);

// Reset Password
export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (
    data: ResetPasswordData | LegacyResetPasswordData,
    { rejectWithValue },
  ) => {
    try {
      await resetPasswordApi(data);
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل إعادة تعيين كلمة المرور");
    }
  },
);

// Load user from storage (on app start)
export const loadUserFromStorage = createAsyncThunk(
  "auth/loadUserFromStorage",
  async (_, { rejectWithValue }) => {
    try {
      const [accessToken, user] = await Promise.all([
        tokenStorage.getAccessToken(),
        userStorage.getUser<User>(),
      ]);

      if (!accessToken || !user) {
        throw new Error("لا توجد بيانات محفوظة");
      }

      // Update cached token for immediate use
      updateCachedToken(accessToken);

      const refreshTokenValue = await tokenStorage.getRefreshToken();

      return {
        user,
        tokens: {
          accessToken,
          refreshToken: refreshTokenValue || "",
        },
      };
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل بيانات المستخدم");
    }
  },
);

// Upload Profile Picture - Real API call
export const uploadProfilePicture = createAsyncThunk(
  "auth/uploadProfilePicture",
  async (imageUri: string, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { auth: AuthState };
      const user = state.auth.user;
      const currentName =
        typeof user?.name === "string"
          ? user.name
          : (user?.name as any)?.ar || (user?.name as any)?.en || "trainer";
      const updatedUser = await uploadProfilePictureApi(imageUri, currentName);
      // Save updated user to storage
      await userStorage.saveUser(updatedUser);
      return updatedUser;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل الصورة");
    }
  },
);

// Update Profile - Real API call
export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (
    data: { name?: { ar?: string; en?: string }; image?: any },
    { rejectWithValue },
  ) => {
    try {
      const updatedUser = await updateProfileApi(data);
      // Save updated user to storage
      await userStorage.saveUser(updatedUser);
      return updatedUser;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحديث البيانات");
    }
  },
);

// Change Password - Real API call
export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (
    data: { oldPassword: string; newPassword: string },
    { rejectWithValue },
  ) => {
    try {
      await changePasswordApi(data);
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تغيير كلمة المرور");
    }
  },
);

// Fetch Profile - Get current user profile from API
export const fetchProfile = createAsyncThunk(
  "auth/fetchProfile",
  async (_, { rejectWithValue }) => {
    try {
      const user = await getProfileApi();
      // Save updated user to storage
      await userStorage.saveUser(user);
      return user;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل جلب بيانات الملف الشخصي");
    }
  },
);

// Delete Account
export const deleteAccount = createAsyncThunk(
  "auth/deleteAccount",
  async (_, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      // await authService.deleteAccount();

      // Mock API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Clear tokens and user data
      await tokenStorage.clearTokens();
      await userStorage.clearUser();
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل حذف الحساب");
    }
  },
);

/**
 * Auth Slice
 */
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Clear error
    clearError: (state) => {
      state.error = null;
    },
    // Set user
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
    // Clear auth state
    clearAuth: (state) => {
      state.user = null;
      state.tokens = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.tokens = action.payload.tokens;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Logout
    builder
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.tokens = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logout.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        // Still clear auth even if logout fails
        state.user = null;
        state.tokens = null;
        state.isAuthenticated = false;
      });

    // Forgot Password
    builder
      .addCase(forgotPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(forgotPassword.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Reset Password
    builder
      .addCase(resetPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Load user from storage
    builder
      .addCase(loadUserFromStorage.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(loadUserFromStorage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.tokens = action.payload.tokens;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loadUserFromStorage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });

    // Upload Profile Picture
    builder
      .addCase(uploadProfilePicture.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(uploadProfilePicture.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(uploadProfilePicture.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update Profile
    builder
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Change Password
    builder
      .addCase(changePassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Delete Account
    builder
      .addCase(deleteAccount.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteAccount.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.tokens = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(deleteAccount.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch Profile
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

// Export actions
export const { clearError, setUser, clearAuth } = authSlice.actions;

// Export reducer
export default authSlice.reducer;

// Selectors
export const selectAuth = (state: { auth: AuthState }) => state.auth;
export const selectUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  state.auth.isAuthenticated;
export const selectAuthLoading = (state: { auth: AuthState }) =>
  state.auth.isLoading;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;
