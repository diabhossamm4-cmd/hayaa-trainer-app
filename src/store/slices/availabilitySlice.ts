/**
 * Availability Slice - Trainer Availability State Management
 */

import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { API_ENDPOINTS, apiClient } from "../../api/apiClient";
import type {
  AvailabilityState,
  CreateAvailabilityRequest
} from "../../store/types";

const initialState: AvailabilityState = {
  availabilities: [],
  isLoading: false,
  error: null,
};

// Fetch all availabilities
export const fetchAvailabilities = createAsyncThunk(
  "availability/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_AVAILABILITY.LIST,
      );
      const data = response?.data || response;
      return Array.isArray(data) ? data : [];
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل جلب الأوقات المتاحة");
    }
  },
);

// Fetch availability by ID
export const fetchAvailabilityById = createAsyncThunk(
  "availability/fetchById",
  async (availabilityId: string, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.TRAINER_AVAILABILITY.SHOW(availabilityId),
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل جلب تفاصيل الوقت المتاح");
    }
  },
);

// Create/update availabilities (bulk)
export const saveAvailabilities = createAsyncThunk(
  "availability/save",
  async (availabilities: CreateAvailabilityRequest[], { rejectWithValue }) => {
    try {
      const response: any = await apiClient.post(
        API_ENDPOINTS.TRAINER_AVAILABILITY.CREATE,
        {
          availabilities,
        },
      );
      const data = response?.data || response;
      return Array.isArray(data) ? data : [];
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل حفظ الأوقات المتاحة");
    }
  },
);

// Delete availability (API uses GET for delete on this endpoint)
export const deleteAvailability = createAsyncThunk(
  "availability/delete",
  async (availabilityId: string, { rejectWithValue }) => {
    try {
      await apiClient.get(
        API_ENDPOINTS.TRAINER_AVAILABILITY.SHOW(availabilityId),
      );
      return availabilityId;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل حذف الوقت المتاح");
    }
  },
);

const availabilitySlice = createSlice({
  name: "availability",
  initialState,
  reducers: {
    clearAvailabilityError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch all
    builder
      .addCase(fetchAvailabilities.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAvailabilities.fulfilled, (state, action) => {
        state.isLoading = false;
        state.availabilities = action.payload;
        state.error = null;
      })
      .addCase(fetchAvailabilities.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch by ID
    builder
      .addCase(fetchAvailabilityById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAvailabilityById.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(fetchAvailabilityById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Save (bulk create/update)
    builder
      .addCase(saveAvailabilities.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(saveAvailabilities.fulfilled, (state, action) => {
        state.isLoading = false;
        state.availabilities = action.payload;
        state.error = null;
      })
      .addCase(saveAvailabilities.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Delete
    builder
      .addCase(deleteAvailability.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteAvailability.fulfilled, (state, action) => {
        state.isLoading = false;
        state.availabilities = state.availabilities.filter(
          (a) => a.id !== action.payload,
        );
        state.error = null;
      })
      .addCase(deleteAvailability.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearAvailabilityError } = availabilitySlice.actions;
export default availabilitySlice.reducer;

// Selectors
export const selectAvailabilities = (state: {
  availability: AvailabilityState;
}) => state.availability.availabilities;
export const selectAvailabilityLoading = (state: {
  availability: AvailabilityState;
}) => state.availability.isLoading;
export const selectAvailabilityError = (state: {
  availability: AvailabilityState;
}) => state.availability.error;
