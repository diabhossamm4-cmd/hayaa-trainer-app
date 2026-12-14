import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiClient, API_ENDPOINTS } from "../../api/apiClient";

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
  data?: Record<string, any>;
}

interface NotificationsState {
  notifications: AppNotification[];
  isLoading: boolean;
  isLoadingMore: boolean;
  currentPage: number;
  hasMore: boolean;
  error: string | null;
}

const initialState: NotificationsState = {
  notifications: [],
  isLoading: false,
  isLoadingMore: false,
  currentPage: 1,
  hasMore: true,
  error: null,
};

export const fetchNotifications = createAsyncThunk(
  "notifications/fetchNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const response = (await apiClient.get(API_ENDPOINTS.NOTIFICATIONS.LIST, {
        params: { page: 1, per_page: 15 },
      })) as { data: AppNotification[]; meta?: { pagination?: { last_page?: number } } };
      const lastPage = response.meta?.pagination?.last_page ?? 1;
      return { notifications: response.data || [], hasMore: lastPage > 1 };
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل الإشعارات");
    }
  }
);

export const fetchMoreNotifications = createAsyncThunk(
  "notifications/fetchMoreNotifications",
  async (page: number, { rejectWithValue }) => {
    try {
      const response = (await apiClient.get(API_ENDPOINTS.NOTIFICATIONS.LIST, {
        params: { page, per_page: 15 },
      })) as { data: AppNotification[]; meta?: { pagination?: { last_page?: number } } };
      const lastPage = response.meta?.pagination?.last_page ?? page;
      return { notifications: response.data || [], hasMore: page < lastPage, page };
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل المزيد");
    }
  }
);

export const markNotificationRead = createAsyncThunk(
  "notifications/markNotificationRead",
  async (id: string, { rejectWithValue }) => {
    try {
      await apiClient.post(API_ENDPOINTS.NOTIFICATIONS.READ(id));
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحديث الإشعار");
    }
  }
);

export const storeFcmToken = createAsyncThunk(
  "notifications/storeFcmToken",
  async (payload: { token: string; device_type: "android" | "ios" | "web" }, { rejectWithValue }) => {
    try {
      await apiClient.post(API_ENDPOINTS.FCM.STORE, payload);
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تسجيل الإشعارات");
    }
  }
);

export const deleteFcmToken = createAsyncThunk(
  "notifications/deleteFcmToken",
  async (token: string, { rejectWithValue }) => {
    try {
      await apiClient.delete(API_ENDPOINTS.FCM.DELETE, { data: { token } });
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل حذف التوكن");
    }
  }
);

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(markNotificationRead.fulfilled, (state, action) => {
      const id = action.payload;
      const n = state.notifications.find((n) => n.id === id);
      if (n) n.read_at = new Date().toISOString();
    });
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notifications = action.payload.notifications;
        state.hasMore = action.payload.hasMore;
        state.currentPage = 1;
        state.error = null;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(fetchMoreNotifications.pending, (state) => {
        state.isLoadingMore = true;
        state.error = null;
      })
      .addCase(fetchMoreNotifications.fulfilled, (state, action) => {
        state.isLoadingMore = false;
        state.notifications = [...state.notifications, ...action.payload.notifications];
        state.hasMore = action.payload.hasMore;
        state.currentPage = action.payload.page;
        state.error = null;
      })
      .addCase(fetchMoreNotifications.rejected, (state, action) => {
        state.isLoadingMore = false;
        state.error = action.payload as string;
      });
  },
});

export default notificationsSlice.reducer;

export const selectNotifications = (state: { notifications: NotificationsState }) =>
  state.notifications.notifications;
export const selectNotificationsLoading = (state: { notifications: NotificationsState }) =>
  state.notifications.isLoading;
export const selectNotificationsLoadingMore = (state: { notifications: NotificationsState }) =>
  state.notifications.isLoadingMore;
export const selectNotificationsHasMore = (state: { notifications: NotificationsState }) =>
  state.notifications.hasMore;
export const selectNotificationsCurrentPage = (state: { notifications: NotificationsState }) =>
  state.notifications.currentPage;
export const selectUnreadCount = (state: { notifications: NotificationsState }) =>
  state.notifications.notifications.filter((n) => !n.read_at).length;
