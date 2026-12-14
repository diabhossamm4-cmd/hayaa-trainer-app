/**
 * Consolidated Types (moved from src/types/*)
 * Used across services, slices, hooks, and components
 */

/* ============== Auth ============== */
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  password_confirmation?: string;
  name: { ar: string; en: string };
  phone?: string;
  image?: any;
}

export interface SimpleRegisterData {
  email: string;
  password: string;
  name: string;
  phone: string;
}

export interface LocalizedString {
  ar: string;
  en: string;
}

export interface User {
  id: string;
  email: string;
  name: string | LocalizedString;
  phone?: string;
  role: "trainer" | "parent" | "admin" | "client" | "manager";
  avatar?: string;
  image?: string;
  profileImage?: string;
  status?: "active" | "inactive" | "pending";
  created_at?: string;
  updated_at?: string;
  createdAt?: string;
}

export interface TrainerUser extends User {
  role: "trainer";
  skills?: { id: string; name: LocalizedString }[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  token_type?: string;
  expires_in?: number;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: { user: User; token: string; token_type: string; expires_in?: number };
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  token: string;
  password: string;
  password_confirmation: string;
}

export interface LegacyResetPasswordData {
  email: string;
  code: string;
  newPassword: string;
}

export interface ProfileResponse {
  success: boolean;
  message: string;
  data: User;
}

export const getLocalizedName = (
  name: string | LocalizedString | undefined | null,
  locale: "ar" | "en" = "ar",
): string => {
  if (!name) return "";
  if (typeof name === "string") return name;
  return name[locale] || name.ar || name.en || "";
};

/* ============== Profile ============== */
export interface TrainerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  bio?: string;
  role?: "trainer" | "parent" | "admin" | "client" | "manager";
  status?: "active" | "inactive" | "pending";
  specializations?: string[];
  certifications?: string[];
  languages?: string[];
  availability?: {
    monday: TimeSlot[];
    tuesday: TimeSlot[];
    wednesday: TimeSlot[];
    thursday: TimeSlot[];
    friday: TimeSlot[];
    saturday: TimeSlot[];
    sunday: TimeSlot[];
  };
  performanceStats?: {
    totalSessions: number;
    completedSessions: number;
    averageRating: number;
    totalClients: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface TimeSlot {
  start: string;
  end: string;
}

export interface UpdateProfileData {
  name?: string | { ar: string; en: string };
  email?: string;
  phone?: string;
  bio?: string;
  avatar?: string;
  specializations?: string[];
  certifications?: string[];
  languages?: string[];
}

export interface NotificationPreferences {
  sessionReminders: boolean;
  changeRequests: boolean;
  newMessages: boolean;
  performanceUpdates: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
}

export interface ProfileState {
  profile: TrainerProfile | null;
  notificationPreferences: NotificationPreferences;
  isLoading: boolean;
  error: string | null;
}

/* ============== Sessions ============== */
export type SessionStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "postponed"
  | "rescheduled";

export type SessionType = "indoor" | "outdoor" | "group" | "private";

export type RequestStatus = "pending" | "approved" | "rejected" | "contacted";

export type ChangeRequestType = "postponement" | "cancellation";

export type AttendanceStatusType = "present" | "absent" | "late";

export interface Client {
  id: string;
  first_name?: LocalizedString;
  last_name?: LocalizedString;
  name?: string | LocalizedString;
  age?: number;
  gender?: "male" | "female" | "other";
  birth_date?: string;
  avatar?: string;
  image?: string;
  medical_notes?: LocalizedString;
  medicalNotes?: string;
  skill_level?: string;
}

export interface Facility {
  id: string;
  name: LocalizedString;
  address: LocalizedString;
  type: "indoor" | "outdoor";
  capacity: number | null;
  latitude: number;
  longitude: number;
  is_active: boolean;
}

export interface Location {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface TrainingProgram {
  id: string;
  name: string | LocalizedString;
  description?: string | LocalizedString;
  duration?: number;
  objectives?: string[];
}

export interface ApiTrainer {
  id: string;
  name: string;
  email: string;
  image?: string;
  isAdmin: boolean;
  isParent: boolean;
  isTrainer: boolean;
}

export interface ApiProgram {
  id: string;
  title: string;
  description: string;
  program_type: "custom" | "day_use" | "compensation";
  price: number;
  billing_cycle: "weekly" | "monthly" | "one_time" | "per_session";
  total_sessions: number | null;
  is_unified_invoice: boolean;
  is_active: boolean;
  created_at: string;
}

export interface ApiSession {
  id: string;
  program_id: string;
  trainer_id: string;
  facility_id: string | null;
  session_date: string;
  start_time: string;
  end_time: string;
  session_type: SessionType;
  status: SessionStatus;
  is_compensation: boolean;
  created_at: string;
  updated_at: string;
  trainer?: ApiTrainer;
  facility?: Facility | null;
  program?: ApiProgram;
  clients?: Client[];
}

export interface Session {
  id: string;
  trainerId: string;
  trainerName: string;
  clients: Client[];
  program: TrainingProgram;
  location: Location;
  type: SessionType;
  status: SessionStatus;
  scheduledAt: string;
  startTime: string;
  endTime: string;
  duration: number;
  notes?: string;
  isCompensation: boolean;
  originalSessionId?: string;
  session_date?: string;
  start_time?: string;
  end_time?: string;
  facility?: Facility | null;
  facilityType?: "indoor" | "outdoor";
}

export interface ApiSessionReport {
  id?: string;
  session_id: string;
  notes: LocalizedString;
  achievements?: LocalizedString;
  client_performance?: number;
  media_urls?: string[];
  submitted_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SessionReport {
  sessionId: string;
  notes: string;
  achievements: string[];
  clientPerformance: number;
  mediaUrls: string[];
  images?: string[] | any[];
  submittedAt: string;
}

export interface TrainerRequest {
  id: string;
  session_id: string;
  trainer_id: string;
  request: string | LocalizedString;
  status: string;
  admin_notes?: string | LocalizedString;
  created_at: string;
  updated_at: string;
  session?: ApiSession & {
    session_date?: string;
    start_time?: string;
    end_time?: string;
    session_type?: string;
    program?: { id: string; title?: string; name?: LocalizedString };
    facility?: { id: string; name?: LocalizedString };
  };
  trainer?: { id: string; name: string | LocalizedString };
}

export interface ChangeRequest {
  id: string;
  sessionId: string;
  type: ChangeRequestType;
  status: RequestStatus;
  reason: string;
  requestedDate?: string;
  createdAt: string;
  respondedAt?: string;
  responseNote?: string;
}

export interface SessionsState {
  sessions: Session[];
  todaySessions: Session[];
  upcomingSessions: Session[];
  selectedSession: Session | null;
  changeRequests: ChangeRequest[];
  isLoading: boolean;
  isLoadingMore: boolean;
  currentPage: number;
  hasMore: boolean;
  error: string | null;
}

export const mapApiSessionToSession = (apiSession: ApiSession): Session => {
  const locale = "ar";
  const getName = (name: string | LocalizedString | undefined): string => {
    if (!name) return "";
    if (typeof name === "string") return name;
    return name[locale] || name.ar || name.en || "";
  };

  const duration = (() => {
    try {
      const [sh, sm] = apiSession.start_time.split(":").map(Number);
      const [eh, em] = apiSession.end_time.split(":").map(Number);
      return eh * 60 + em - (sh * 60 + sm);
    } catch {
      return 60;
    }
  })();

  return {
    id: apiSession.id,
    trainerId: apiSession.trainer_id,
    trainerName: apiSession.trainer?.name || "",
    clients: (apiSession.clients || []).map((c) => ({
      ...c,
      name:
        getName(c.name) ||
        [getName(c.first_name), getName(c.last_name)]
          .filter(Boolean)
          .join(" ") ||
        "",
    })),
    program: {
      id: apiSession.program?.id || apiSession.program_id,
      name: apiSession.program?.title || "",
      description: apiSession.program?.description || "",
    },
    location: apiSession.facility
      ? {
          id: apiSession.facility.id,
          name: getName(apiSession.facility.name),
          address: getName(apiSession.facility.address),
          latitude: apiSession.facility.latitude,
          longitude: apiSession.facility.longitude,
        }
      : { id: "", name: "", address: "", latitude: 0, longitude: 0 },
    type: apiSession.session_type,
    status: apiSession.status,
    scheduledAt: `${apiSession.session_date}T${apiSession.start_time}`,
    startTime: apiSession.start_time,
    endTime: apiSession.end_time,
    duration,
    isCompensation: apiSession.is_compensation,
    session_date: apiSession.session_date,
    start_time: apiSession.start_time,
    end_time: apiSession.end_time,
    facility: apiSession.facility,
    facilityType: (apiSession.facility as any)?.type ?? undefined,
  };
};

/* ============== Attendance ============== */
export type AttendanceStatus = "pending" | "submitted" | "cancelled";
export type ClientAttendanceStatus = "present" | "absent" | "late";

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface GeofenceConfig {
  centerLatitude: number;
  centerLongitude: number;
  radius: number;
}

export interface AttendanceDetail {
  id: string;
  attendance_id: string;
  client_id: string;
  attendance_status: ClientAttendanceStatus;
  notes: LocalizedString;
  late_minutes: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  client?: {
    id: string;
    first_name: LocalizedString;
    last_name: LocalizedString;
    image?: string;
  };
}

export interface ApiAttendance {
  id: string;
  session_id: string;
  recorded_by: string;
  status: AttendanceStatus;
  created_at: string;
  updated_at: string;
  details: AttendanceDetail[];
}

export interface CreateAttendanceRequest {
  session_id: string;
  details: {
    client_id: string;
    attendance_status: ClientAttendanceStatus;
    late_minutes?: number;
    notes?: LocalizedString;
  }[];
}

export interface UpdateAttendanceRequest {
  details: {
    client_id: string;
    attendance_status: ClientAttendanceStatus;
    late_minutes?: number;
    notes?: LocalizedString;
  }[];
}

export interface CheckInData {
  sessionId: string;
  location: Coordinates;
  timestamp: string;
  isManual?: boolean;
}

export interface CheckOutData {
  sessionId: string;
  attendanceId: string;
  location: Coordinates;
  timestamp: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  trainerId: string;
  status: "checked_in" | "checked_out" | "absent" | "late";
  checkInTime?: string;
  checkInLocation?: Coordinates;
  checkOutTime?: string;
  checkOutLocation?: Coordinates;
  isWithinGeofence: boolean;
  isLate: boolean;
  notes?: string;
}

export interface AttendanceStats {
  totalSessions: number;
  attendedSessions: number;
  lateArrivals: number;
  absences: number;
  attendanceRate: number;
}

export interface AttendanceState {
  records: AttendanceRecord[];
  currentAttendance: AttendanceRecord | null;
  stats: AttendanceStats | null;
  isCheckingIn: boolean;
  isLoading: boolean;
  error: string | null;
}

export const mapApiAttendanceToRecord = (
  apiAttendance: ApiAttendance,
  trainerId: string,
): AttendanceRecord => ({
  id: apiAttendance.id,
  sessionId: apiAttendance.session_id,
  trainerId,
  status: apiAttendance.status === "submitted" ? "checked_in" : "absent",
  checkInTime: apiAttendance.created_at,
  isWithinGeofence: true,
  isLate: false,
});

/* ============== Availability ============== */
/** API uses numeric day_of_week: 0=Sunday … 6=Saturday */
export type DayOfWeek = number;

/** String-based day name used for display / mapping */
export type DayOfWeekName =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

export const DAY_OF_WEEK_NAMES: DayOfWeekName[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export interface Availability {
  id: string;
  trainer_id: string;
  day_of_week: DayOfWeek | { value: number; label: string };
  start_time: string;
  end_time: string;
  is_available: boolean;
  notes?: LocalizedString;
  created_at: string;
  updated_at: string;
}

export interface CreateAvailabilityRequest {
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  is_available?: boolean;
  notes?: LocalizedString;
}

export interface AvailabilityState {
  availabilities: Availability[];
  isLoading: boolean;
  error: string | null;
}

export interface AvailabilityListResponse {
  success: boolean;
  message: string;
  data: Availability[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface AvailabilityResponse {
  success: boolean;
  message: string;
  data: Availability;
}

/* ============== GPS Tracking ============== */
export type SwimmerStatus = "active" | "resting" | "inactive";

export interface SwimmerTrackingData {
  id: string;
  clientId: string;
  name: string;
  initials: string;
  avatar?: string;
  location: string;
  status: SwimmerStatus;
  distance: number;
  speed: number;
  heartRate: number;
  lastUpdated: Date;
}

export interface LiveSessionData {
  sessionId: string;
  isLive: boolean;
  startTime: string;
  elapsedTime: number;
  facility: {
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  } | null;
  activeSwimmers: number;
  totalSwimmers: number;
  avgSpeed: number;
  swimmers: SwimmerTrackingData[];
}

export interface GPSTrackingState {
  liveSession: LiveSessionData | null;
  isLoading: boolean;
  error: string | null;
  lastRefresh: Date | null;
}

export interface LiveSessionApiResponse {
  success: boolean;
  message: string;
  data: {
    session: Session;
    tracking: {
      swimmers: {
        client_id: string;
        status: SwimmerStatus;
        distance_meters: number;
        speed_ms: number;
        heart_rate_bpm: number;
        updated_at: string;
      }[];
    } | null;
  };
}

/* ============== API helpers ============== */
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface ApiError {
  message: string;
  statusCode: number;
  errors?: Record<string, string[]>;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface QueryParams {
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: Record<string, any>;
}

/* ============== Navigation ============== */
export type RootStackParamList = {
  index: undefined;
  "(auth)/forgot-password": undefined;
  "(auth)/reset-password": undefined;
  "(tabs)": undefined;
  "session/[id]": { id: string };
  "session/report": { sessionId: string };
  "modals/change-request": {
    sessionId: string;
    type: "postponement" | "cancellation";
  };
  "modals/media-upload": { sessionId: string };
};

export type TabsParamList = {
  dashboard: undefined;
  schedule: undefined;
  attendance: undefined;
  profile: undefined;
};
