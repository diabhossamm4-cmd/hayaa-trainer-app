/**
 * Redux Hooks
 * Typed versions of useDispatch and useSelector + domain hooks
 */

import { useCallback } from 'react';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import type { RootState, AppDispatch } from './index';

// Typed hooks
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// ===== useAuth =====
import {
  clearError,
  forgotPassword,
  loadUserFromStorage,
  login,
  logout,
  resetPassword,
  selectAuth,
  selectAuthError,
  selectAuthLoading,
  selectIsAuthenticated,
  selectUser,
} from './slices/authSlice';
import type {
  ForgotPasswordData,
  LegacyResetPasswordData,
  LoginCredentials,
  ResetPasswordData,
} from './types';

export const useAuth = () => {
  const dispatch = useAppDispatch();

  // Selectors
  const auth = useAppSelector(selectAuth);
  const user = useAppSelector(selectUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isLoading = useAppSelector(selectAuthLoading);
  const error = useAppSelector(selectAuthError);

  // Actions
  const handleLogin = useCallback(
    async (credentials: LoginCredentials) => {
      try {
        await dispatch(login(credentials)).unwrap();
        return { success: true };
      } catch (error: any) {
        return { success: false, error: error || 'فشل تسجيل الدخول' };
      }
    },
    [dispatch],
  );

  const handleLogout = useCallback(async () => {
    try {
      await dispatch(logout()).unwrap();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error || 'فشل تسجيل الخروج' };
    }
  }, [dispatch]);

  const handleForgotPassword = useCallback(
    async (data: ForgotPasswordData) => {
      try {
        await dispatch(forgotPassword(data)).unwrap();
        return { success: true };
      } catch (error: any) {
        return {
          success: false,
          error: error || 'فشل إرسال رابط استعادة كلمة المرور',
        };
      }
    },
    [dispatch],
  );

  const handleResetPassword = useCallback(
    async (data: ResetPasswordData | LegacyResetPasswordData) => {
      try {
        await dispatch(resetPassword(data as ResetPasswordData)).unwrap();
        return { success: true };
      } catch (error: any) {
        return {
          success: false,
          error: error || 'فشل إعادة تعيين كلمة المرور',
        };
      }
    },
    [dispatch],
  );

  const loadUser = useCallback(async () => {
    try {
      await dispatch(loadUserFromStorage()).unwrap();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error || 'فشل تحميل بيانات المستخدم' };
    }
  }, [dispatch]);

  const clearAuthError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  return {
    // State
    auth,
    user,
    isAuthenticated,
    isLoading,
    error,

    // Actions
    login: handleLogin,
    logout: handleLogout,
    forgotPassword: handleForgotPassword,
    resetPassword: handleResetPassword,
    loadUser,
    clearError: clearAuthError,
  };
};
