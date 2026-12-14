/**
 * Sessions Slice - Session Management State
 */

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import type { SessionsState, Session, ChangeRequest, SessionReport, ChangeRequestType, ApiSession, SessionStatus, AttendanceStatusType } from '../../store/types';
import { mapApiSessionToSession } from '../../store/types';
import { apiClient } from '../../api/apiClient';
import { API_ENDPOINTS } from '../../api/apiClient';
import { apiCache, CACHE_KEYS, CACHE_TTL } from '../../utils/cache';

// Initial state
const initialState: SessionsState = {
  sessions: [],
  todaySessions: [],
  upcomingSessions: [],
  selectedSession: null,
  changeRequests: [],
  isLoading: false,
  isLoadingMore: false,
  currentPage: 1,
  hasMore: true,
  error: null,
};

/**
 * Async Thunks (Actions)
 */

// Fetch all sessions (page 1)
export const fetchSessions = createAsyncThunk(
  'sessions/fetchSessions',
  async (_, { rejectWithValue }) => {
    try {
      const response = (await apiClient.get(API_ENDPOINTS.TRAINER_SESSIONS.LIST, {
        params: { page: 1, per_page: 10 },
      })) as { data: ApiSession[]; meta?: { pagination?: { last_page?: number; current_page?: number } } };
      const sessions = (response.data || []).map(mapApiSessionToSession);
      const lastPage = response.meta?.pagination?.last_page ?? 1;
      return { sessions, hasMore: lastPage > 1 };
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل الجلسات');
    }
  }
);

// Load more sessions (next page)
export const fetchMoreSessions = createAsyncThunk(
  'sessions/fetchMoreSessions',
  async (page: number, { rejectWithValue }) => {
    try {
      const response = (await apiClient.get(API_ENDPOINTS.TRAINER_SESSIONS.LIST, {
        params: { page, per_page: 10 },
      })) as { data: ApiSession[]; meta?: { pagination?: { last_page?: number; current_page?: number } } };
      const sessions = (response.data || []).map(mapApiSessionToSession);
      const lastPage = response.meta?.pagination?.last_page ?? page;
      return { sessions, hasMore: page < lastPage, page };
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل المزيد من الجلسات');
    }
  }
);

// Fetch today's sessions
export const fetchTodaySessions = createAsyncThunk(
  'sessions/fetchTodaySessions',
  async (params: { forceRefresh?: boolean } | undefined, { rejectWithValue }) => {
    try {
      return await apiCache.getOrFetch(
        CACHE_KEYS.SESSIONS_TODAY,
        async () => {
          const response = (await apiClient.get(API_ENDPOINTS.TRAINER_SESSIONS.TODAY)) as {
            data: ApiSession[];
          };
          return response.data.map(mapApiSessionToSession);
        },
        { ttl: CACHE_TTL.SHORT, forceRefresh: params?.forceRefresh },
      );
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل جلسات اليوم');
    }
  }
);

// Fetch upcoming sessions
export const fetchUpcomingSessions = createAsyncThunk(
  'sessions/fetchUpcomingSessions',
  async (params: { forceRefresh?: boolean } | undefined, { rejectWithValue }) => {
    try {
      return await apiCache.getOrFetch(
        CACHE_KEYS.SESSIONS_UPCOMING,
        async () => {
          const response = (await apiClient.get(API_ENDPOINTS.TRAINER_SESSIONS.UPCOMING)) as {
            data: ApiSession[];
          };
          return response.data.map(mapApiSessionToSession);
        },
        { ttl: CACHE_TTL.MEDIUM, forceRefresh: params?.forceRefresh },
      );
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل الجلسات القادمة');
    }
  }
);

// Fetch session by ID
export const fetchSessionById = createAsyncThunk(
  'sessions/fetchSessionById',
  async (sessionId: string, { rejectWithValue }) => {
    try {
      return await apiCache.getOrFetch(
        CACHE_KEYS.SESSION_DETAIL(sessionId),
        async () => {
          const response = (await apiClient.get(
            API_ENDPOINTS.TRAINER_SESSIONS.SHOW(sessionId),
          )) as { data: ApiSession };
          return mapApiSessionToSession(response.data);
        },
        { ttl: CACHE_TTL.MEDIUM },
      );
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل تفاصيل الجلسة');
    }
  }
);

// Submit session report
export const submitSessionReport = createAsyncThunk(
  'sessions/submitSessionReport',
  async (report: SessionReport, { rejectWithValue }) => {
    try {
      if (!report.sessionId) throw new Error("معرف الجلسة مطلوب");
      if (!report.notes || report.notes.length < 10) {
        throw new Error("الملاحظات يجب أن تكون 10 أحرف على الأقل");
      }
      const payload: any = {
        session_id: report.sessionId,
        notes: report.notes,
      };
      if (report.images && report.images.length > 0) {
        payload.images = report.images;
      }
      await apiClient.post("/admin/session-report", payload);
      return;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل إرسال التقرير');
    }
  }
);

// Submit change request (postponement/cancellation)
export const submitChangeRequest = createAsyncThunk(
  'sessions/submitChangeRequest',
  async (
    data: { sessionId: string; type: ChangeRequestType; reason: string; requestedDate?: string },
    { rejectWithValue }
  ) => {
    try {
      if (!data.sessionId) throw new Error("معرف الجلسة مطلوب");
      if (!data.reason || data.reason.length < 10) {
        throw new Error("السبب يجب أن يكون 10 أحرف على الأقل");
      }
      // لا يوجد endpoint واضح، نحتفظ محلياً
      const newReq: ChangeRequest = {
        id: `${Date.now()}`,
        sessionId: data.sessionId,
        type: data.type,
        status: "pending",
        reason: data.reason,
        requestedDate: data.requestedDate,
        createdAt: new Date().toISOString(),
      };
      // يمكن تخزينه في local storage لو أردنا
      return newReq;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل إرسال الطلب');
    }
  }
);

// Fetch change requests
export const fetchChangeRequests = createAsyncThunk(
  'sessions/fetchChangeRequests',
  async (_, { rejectWithValue }) => {
    try {
      // لا يوجد API فعلي؛ نعيد قائمة فارغة مؤقتاً
      return [] as ChangeRequest[];
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل تحميل الطلبات');
    }
  }
);

// Cancel change request
export const cancelChangeRequest = createAsyncThunk(
  'sessions/cancelChangeRequest',
  async (requestId: string, { rejectWithValue }) => {
    try {
      // لا يوجد API؛ ننجح محلياً
      return requestId;
    } catch (error: any) {
      return rejectWithValue(error.message || 'فشل إلغاء الطلب');
    }
  }
);

/**
 * Sessions Slice
 */
const sessionsSlice = createSlice({
  name: 'sessions',
  initialState,
  reducers: {
    // Clear error
    clearError: (state) => {
      state.error = null;
    },
    // Set selected session
    setSelectedSession: (state, action: PayloadAction<Session | null>) => {
      state.selectedSession = action.payload;
    },
    // Clear sessions
    clearSessions: (state) => {
      state.sessions = [];
      state.todaySessions = [];
      state.upcomingSessions = [];
      state.selectedSession = null;
      state.changeRequests = [];
      state.error = null;
    },
    // Update session status (optimistic update)
    updateSessionStatus: (state, action: PayloadAction<{ sessionId: string; status: any }>) => {
      const session = state.sessions.find((s) => s.id === action.payload.sessionId);
      if (session) {
        session.status = action.payload.status;
      }
      const todaySession = state.todaySessions.find((s) => s.id === action.payload.sessionId);
      if (todaySession) {
        todaySession.status = action.payload.status;
      }
    },
  },
  extraReducers: (builder) => {
    // Fetch all sessions
    builder
      .addCase(fetchSessions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.sessions = action.payload.sessions;
        state.hasMore = action.payload.hasMore;
        state.currentPage = 1;
        state.error = null;
      })
      .addCase(fetchSessions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch more sessions (pagination)
    builder
      .addCase(fetchMoreSessions.pending, (state) => {
        state.isLoadingMore = true;
        state.error = null;
      })
      .addCase(fetchMoreSessions.fulfilled, (state, action) => {
        state.isLoadingMore = false;
        state.sessions = [...state.sessions, ...action.payload.sessions];
        state.hasMore = action.payload.hasMore;
        state.currentPage = action.payload.page;
        state.error = null;
      })
      .addCase(fetchMoreSessions.rejected, (state, action) => {
        state.isLoadingMore = false;
        state.error = action.payload as string;
      });

    // Fetch today's sessions
    builder
      .addCase(fetchTodaySessions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTodaySessions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.todaySessions = action.payload;
        state.error = null;
      })
      .addCase(fetchTodaySessions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch upcoming sessions
    builder
      .addCase(fetchUpcomingSessions.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUpcomingSessions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.upcomingSessions = action.payload;
        state.error = null;
      })
      .addCase(fetchUpcomingSessions.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch session by ID
    builder
      .addCase(fetchSessionById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSessionById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedSession = action.payload;
        state.error = null;
      })
      .addCase(fetchSessionById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Submit session report
    builder
      .addCase(submitSessionReport.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(submitSessionReport.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(submitSessionReport.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Submit change request
    builder
      .addCase(submitChangeRequest.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(submitChangeRequest.fulfilled, (state, action) => {
        state.isLoading = false;
        state.changeRequests.push(action.payload);
        state.error = null;
      })
      .addCase(submitChangeRequest.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch change requests
    builder
      .addCase(fetchChangeRequests.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchChangeRequests.fulfilled, (state, action) => {
        state.isLoading = false;
        state.changeRequests = action.payload;
        state.error = null;
      })
      .addCase(fetchChangeRequests.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Cancel change request
    builder
      .addCase(cancelChangeRequest.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(cancelChangeRequest.fulfilled, (state, action) => {
        state.isLoading = false;
        state.changeRequests = state.changeRequests.filter((req) => req.id !== action.payload);
        state.error = null;
      })
      .addCase(cancelChangeRequest.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

// Export actions
export const { clearError, setSelectedSession, clearSessions, updateSessionStatus } = sessionsSlice.actions;

// Export reducer
export default sessionsSlice.reducer;

// Selectors
export const selectSessions = (state: { sessions: SessionsState }) => state.sessions.sessions;
export const selectTodaySessions = (state: { sessions: SessionsState }) => state.sessions.todaySessions;
export const selectUpcomingSessions = (state: { sessions: SessionsState }) => state.sessions.upcomingSessions;
export const selectSelectedSession = (state: { sessions: SessionsState }) => state.sessions.selectedSession;
export const selectChangeRequests = (state: { sessions: SessionsState }) => state.sessions.changeRequests;
export const selectSessionsLoading = (state: { sessions: SessionsState }) => state.sessions.isLoading;
export const selectSessionsLoadingMore = (state: { sessions: SessionsState }) => state.sessions.isLoadingMore;
export const selectSessionsHasMore = (state: { sessions: SessionsState }) => state.sessions.hasMore;
export const selectSessionsCurrentPage = (state: { sessions: SessionsState }) => state.sessions.currentPage;
export const selectSessionsError = (state: { sessions: SessionsState }) => state.sessions.error;
export const selectSessionById = (state: { sessions: SessionsState }, sessionId: string) =>
  state.sessions.sessions.find((session) => session.id === sessionId);
