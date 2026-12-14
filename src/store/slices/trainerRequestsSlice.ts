/**
 * Trainer Requests Slice - Trainer Request Management State
 */

import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { API_ENDPOINTS, apiClient } from "../../api/apiClient";
import type { TrainerRequest } from "../../store/types";

interface TrainerRequestsState {
  requests: TrainerRequest[];
  selectedRequest: TrainerRequest | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  currentPage: number;
  hasMore: boolean;
  error: string | null;
}

const initialState: TrainerRequestsState = {
  requests: [],
  selectedRequest: null,
  isLoading: false,
  isLoadingMore: false,
  currentPage: 1,
  hasMore: true,
  error: null,
};

// Fetch all requests (page 1)
export const fetchRequests = createAsyncThunk(
  "trainerRequests/fetchRequests",
  async (
    params: { per_page?: number; page?: number } | undefined,
    { rejectWithValue },
  ) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_REQUESTS.LIST,
        { params: { page: 1, per_page: 10, ...params } },
      );
      const lastPage = response?.meta?.pagination?.last_page ?? 1;
      return { requests: response?.data || [], hasMore: lastPage > 1 };
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل الطلبات");
    }
  },
);

// Load more requests (next page)
export const fetchMoreRequests = createAsyncThunk(
  "trainerRequests/fetchMoreRequests",
  async (page: number, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_REQUESTS.LIST,
        { params: { page, per_page: 10 } },
      );
      const lastPage = response?.meta?.pagination?.last_page ?? page;
      return { requests: response?.data || [], hasMore: page < lastPage, page };
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل المزيد");
    }
  },
);

// Fetch request by ID
export const fetchRequestById = createAsyncThunk(
  "trainerRequests/fetchRequestById",
  async (requestId: string, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_REQUESTS.SHOW(requestId),
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحميل تفاصيل الطلب");
    }
  },
);

// Create request — API expects multipart/form-data with flat keys
export const createRequest = createAsyncThunk(
  "trainerRequests/createRequest",
  async (
    data: {
      session_id: string;
      trainer_id: string;
      request: string | { ar: string; en: string };
    },
    { rejectWithValue },
  ) => {
    try {
      const requestBody = typeof data.request === "string"
        ? { ar: data.request, en: data.request }
        : data.request;
      const response: any = await apiClient.post(
        API_ENDPOINTS.TRAINER_REQUESTS.CREATE,
        {
          session_id: data.session_id,
          trainer_id: data.trainer_id,
          request: requestBody,
        },
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل إنشاء الطلب");
    }
  },
);

// Update request — API expects multipart/form-data with flat keys
export const updateRequest = createAsyncThunk(
  "trainerRequests/updateRequest",
  async (
    {
      requestId,
      data,
    }: {
      requestId: string;
      data: {
        session_id?: string;
        trainer_id?: string;
        request?: string | { ar: string; en: string };
      };
    },
    { rejectWithValue },
  ) => {
    try {
      const body: Record<string, any> = {};
      if (data.session_id) body.session_id = data.session_id;
      if (data.trainer_id) body.trainer_id = data.trainer_id;
      if (data.request) {
        body.request = typeof data.request === "string"
          ? { ar: data.request, en: data.request }
          : data.request;
      }
      const response: any = await apiClient.post(
        API_ENDPOINTS.TRAINER_REQUESTS.UPDATE(requestId),
        body,
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحديث الطلب");
    }
  },
);

// Delete request
export const deleteRequest = createAsyncThunk(
  "trainerRequests/deleteRequest",
  async (requestId: string, { rejectWithValue }) => {
    try {
      await apiClient.delete(API_ENDPOINTS.TRAINER_REQUESTS.DELETE(requestId));
      return requestId;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل حذف الطلب");
    }
  },
);

const trainerRequestsSlice = createSlice({
  name: "trainerRequests",
  initialState,
  reducers: {
    clearRequestsError: (state) => {
      state.error = null;
    },
    clearSelectedRequest: (state) => {
      state.selectedRequest = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch all requests
    builder
      .addCase(fetchRequests.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchRequests.fulfilled, (state, action) => {
        state.isLoading = false;
        state.requests = action.payload.requests;
        state.hasMore = action.payload.hasMore;
        state.currentPage = 1;
        state.error = null;
      })
      .addCase(fetchRequests.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch more requests (pagination)
    builder
      .addCase(fetchMoreRequests.pending, (state) => {
        state.isLoadingMore = true;
        state.error = null;
      })
      .addCase(fetchMoreRequests.fulfilled, (state, action) => {
        state.isLoadingMore = false;
        state.requests = [...state.requests, ...action.payload.requests];
        state.hasMore = action.payload.hasMore;
        state.currentPage = action.payload.page;
        state.error = null;
      })
      .addCase(fetchMoreRequests.rejected, (state, action) => {
        state.isLoadingMore = false;
        state.error = action.payload as string;
      });

    // Fetch request by ID
    builder
      .addCase(fetchRequestById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchRequestById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedRequest = action.payload;
        state.error = null;
      })
      .addCase(fetchRequestById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Create request
    builder
      .addCase(createRequest.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createRequest.fulfilled, (state, action) => {
        state.isLoading = false;
        state.requests.push(action.payload);
        state.error = null;
      })
      .addCase(createRequest.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update request
    builder
      .addCase(updateRequest.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateRequest.fulfilled, (state, action) => {
        state.isLoading = false;
        const idx = state.requests.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.requests[idx] = action.payload;
        if (state.selectedRequest?.id === action.payload.id) {
          state.selectedRequest = action.payload;
        }
        state.error = null;
      })
      .addCase(updateRequest.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Delete request
    builder
      .addCase(deleteRequest.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteRequest.fulfilled, (state, action) => {
        state.isLoading = false;
        state.requests = state.requests.filter((r) => r.id !== action.payload);
        if (state.selectedRequest?.id === action.payload) {
          state.selectedRequest = null;
        }
        state.error = null;
      })
      .addCase(deleteRequest.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearRequestsError, clearSelectedRequest } =
  trainerRequestsSlice.actions;
export default trainerRequestsSlice.reducer;

// Selectors
export const selectTrainerRequests = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.requests;
export const selectSelectedRequest = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.selectedRequest;
export const selectTrainerRequestsLoading = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.isLoading;
export const selectTrainerRequestsLoadingMore = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.isLoadingMore;
export const selectTrainerRequestsHasMore = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.hasMore;
export const selectTrainerRequestsCurrentPage = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.currentPage;
export const selectTrainerRequestsError = (state: {
  trainerRequests: TrainerRequestsState;
}) => state.trainerRequests.error;
