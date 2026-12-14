/**
 * Attendance Slice - Attendance & GPS State Management
 */

import {
  createAsyncThunk,
  createSelector,
  createSlice,
  PayloadAction,
} from "@reduxjs/toolkit";
import * as Location from "expo-location";
import { API_ENDPOINTS, apiClient } from "../../api/apiClient";
import type {
  AttendanceRecord,
  AttendanceState,
  CheckInData,
  Coordinates,
  CreateAttendanceRequest,
  UpdateAttendanceRequest,
} from "../../store/types";
import { GEOFENCE_CONFIG } from "../../utils/constants";

// Initial state
const initialState: AttendanceState = {
  records: [],
  currentAttendance: null,
  stats: null,
  isCheckingIn: false,
  isLoading: false,
  error: null,
};

/**
 * Async Thunks (Actions)
 */

// Check in
export const checkIn = createAsyncThunk(
  "attendance/checkIn",
  async (data: CheckInData, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.post(
        API_ENDPOINTS.ATTENDANCE.CHECK_IN,
        {
          session_id: data.sessionId,
          latitude: data.location.latitude,
          longitude: data.location.longitude,
        },
      );
      const record: AttendanceRecord = {
        id: response?.data?.id?.toString() || Date.now().toString(),
        sessionId: data.sessionId,
        trainerId: "",
        status: "checked_in",
        checkInTime: data.timestamp,
        checkInLocation: data.location,
        isWithinGeofence: true,
        isLate: false,
      };
      return record;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تسجيل الحضور");
    }
  },
);

// Get current location
export const getCurrentLocation = createAsyncThunk(
  "attendance/getCurrentLocation",
  async (_, { rejectWithValue }) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        throw new Error("يجب السماح بالوصول إلى الموقع");
      }
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
      } as Coordinates;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل الحصول على الموقع الحالي");
    }
  },
);

// Validate location (check if within geofence)
export const validateLocation = createAsyncThunk(
  "attendance/validateLocation",
  async (
    data: {
      currentLocation: Coordinates;
      targetLocation: Coordinates;
      radius: number;
    },
    { rejectWithValue },
  ) => {
    try {
      const distance = calculateDistanceMeters(
        data.currentLocation,
        data.targetLocation,
      );
      const isValid =
        distance <= (data.radius || GEOFENCE_CONFIG.DEFAULT_RADIUS);
      return { isValid, distance: Math.round(distance) };
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل التحقق من الموقع");
    }
  },
);

// Local Haversine distance in meters
const calculateDistanceMeters = (coord1: Coordinates, coord2: Coordinates) => {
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
};

// Check out
export const checkOut = createAsyncThunk(
  "attendance/checkOut",
  async (
    data: { sessionId: string; location: Coordinates; notes?: string },
    { rejectWithValue },
  ) => {
    try {
      const response: any = await apiClient.post(
        API_ENDPOINTS.ATTENDANCE.CHECK_OUT,
        {
          session_id: data.sessionId,
          latitude: data.location.latitude,
          longitude: data.location.longitude,
        },
      );
      const rec: AttendanceRecord = {
        id: response?.data?.id?.toString() || Date.now().toString(),
        sessionId: data.sessionId,
        trainerId: "",
        status: "checked_out",
        checkOutTime: new Date().toISOString(),
        checkOutLocation: data.location,
        isWithinGeofence: true,
        isLate: false,
      };
      return rec;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تسجيل الانصراف");
    }
  },
);

// Fetch attendance history
export const fetchAttendanceHistory = createAsyncThunk(
  "attendance/fetchHistory",
  async (
    params:
      | {
          page?: number;
          per_page?: number;
          from_date?: string;
          to_date?: string;
        }
      | undefined,
    { rejectWithValue },
  ) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.ATTENDANCE.HISTORY,
        {
          params,
        },
      );
      const data = response?.data || response;
      return Array.isArray(data) ? data : [];
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل جلب سجل الحضور");
    }
  },
);

// Fetch attendance by ID
export const fetchAttendanceById = createAsyncThunk(
  "attendance/fetchById",
  async (attendanceId: string | number, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.get(
        API_ENDPOINTS.ATTENDANCE.SHOW(attendanceId),
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل جلب تفاصيل الحضور");
    }
  },
);

// Create attendance (record client attendance for a session)
export const createAttendance = createAsyncThunk(
  "attendance/create",
  async (data: CreateAttendanceRequest, { rejectWithValue }) => {
    try {
      const response: any = await apiClient.post(
        API_ENDPOINTS.ATTENDANCE.CREATE,
        data,
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تسجيل الحضور");
    }
  },
);

// Update attendance
export const updateAttendance = createAsyncThunk(
  "attendance/update",
  async (
    {
      attendanceId,
      data,
    }: { attendanceId: string | number; data: UpdateAttendanceRequest },
    { rejectWithValue },
  ) => {
    try {
      const response: any = await apiClient.put(
        API_ENDPOINTS.ATTENDANCE.UPDATE(attendanceId),
        data,
      );
      return response?.data || response;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل تحديث الحضور");
    }
  },
);

// Cancel attendance
export const cancelAttendance = createAsyncThunk(
  "attendance/cancel",
  async (attendanceId: string | number, { rejectWithValue }) => {
    try {
      await apiClient.patch(API_ENDPOINTS.ATTENDANCE.CANCEL(attendanceId));
      return attendanceId;
    } catch (error: any) {
      return rejectWithValue(error.message || "فشل إلغاء الحضور");
    }
  },
);

/**
 * Attendance Slice
 */
const attendanceSlice = createSlice({
  name: "attendance",
  initialState,
  reducers: {
    // Clear error
    clearError: (state) => {
      state.error = null;
    },
    // Clear current attendance
    clearCurrentAttendance: (state) => {
      state.currentAttendance = null;
    },
    // Clear all attendance data
    clearAttendance: (state) => {
      state.records = [];
      state.currentAttendance = null;
      state.stats = null;
      state.error = null;
    },
    // Set current attendance (for optimistic updates)
    setCurrentAttendance: (
      state,
      action: PayloadAction<AttendanceRecord | null>,
    ) => {
      state.currentAttendance = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Check in
    builder
      .addCase(checkIn.pending, (state) => {
        state.isCheckingIn = true;
        state.error = null;
      })
      .addCase(checkIn.fulfilled, (state, action) => {
        state.isCheckingIn = false;
        state.currentAttendance = action.payload;
        state.records.unshift(action.payload); // Add to beginning of array
        state.error = null;
      })
      .addCase(checkIn.rejected, (state, action) => {
        state.isCheckingIn = false;
        state.error = action.payload as string;
      });

    // Check out
    builder
      .addCase(checkOut.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(checkOut.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentAttendance = action.payload;
        // Update the record in the array
        const index = state.records.findIndex(
          (r) => r.id === action.payload.id,
        );
        if (index !== -1) {
          state.records[index] = action.payload;
        }
        state.error = null;
      })
      .addCase(checkOut.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch attendance history
    builder
      .addCase(fetchAttendanceHistory.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceHistory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.records = Array.isArray(action.payload)
          ? action.payload
          : Array.isArray((action.payload as any)?.data)
            ? (action.payload as any).data
            : state.records;
        state.error = null;
      })
      .addCase(fetchAttendanceHistory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Fetch attendance by ID
    builder
      .addCase(fetchAttendanceById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceById.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(fetchAttendanceById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Create attendance
    builder
      .addCase(createAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createAttendance.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(createAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Update attendance
    builder
      .addCase(updateAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateAttendance.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(updateAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Cancel attendance
    builder
      .addCase(cancelAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(cancelAttendance.fulfilled, (state, action) => {
        state.isLoading = false;
        state.records = state.records.filter(
          (r) => r.id !== String(action.payload),
        );
        state.error = null;
      })
      .addCase(cancelAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

// Export actions
export const {
  clearError,
  clearCurrentAttendance,
  clearAttendance,
  setCurrentAttendance,
} = attendanceSlice.actions;

// Export reducer
export default attendanceSlice.reducer;

// Selectors
export const selectAttendanceRecords = (state: {
  attendance: AttendanceState;
}) => state.attendance.records;
export const selectCurrentAttendance = (state: {
  attendance: AttendanceState;
}) => state.attendance.currentAttendance;
export const selectAttendanceStats = (state: { attendance: AttendanceState }) =>
  state.attendance.stats;
export const selectIsCheckingIn = (state: { attendance: AttendanceState }) =>
  state.attendance.isCheckingIn;
export const selectAttendanceError = (state: { attendance: AttendanceState }) =>
  state.attendance.error;
export const selectAttendanceLoading = (state: {
  attendance: AttendanceState;
}) => state.attendance.isCheckingIn;
export const selectTodayAttendance = createSelector(
  (state: { attendance: AttendanceState }) => state.attendance.records,
  (records) => {
    const today = new Date().toDateString();
    return records.filter((record) => {
      if (!record.checkInTime) return false;
      return new Date(record.checkInTime).toDateString() === today;
    });
  },
);
export const selectAttendanceBySessionId = (
  state: { attendance: AttendanceState },
  sessionId: string,
) => state.attendance.records.find((record) => record.sessionId === sessionId);
