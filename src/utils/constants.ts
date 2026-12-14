/**
 * App Constants
 */

// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL,
  TIMEOUT: 30000, // 30 seconds
  RETRY_ATTEMPTS: 3,
};

// Storage Keys
// Note: SecureStore keys must only contain alphanumeric chars, ".", "-", and "_"
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'hayah_access_token',
  REFRESH_TOKEN: 'hayah_refresh_token',
  USER_DATA: 'hayah_user_data',
  LANGUAGE: 'hayah_language',
  THEME: 'hayah_theme',
  NOTIFICATION_PREFS: 'hayah_notification_prefs',
} as const;

// Geofence Configuration
export const GEOFENCE_CONFIG = {
  DEFAULT_RADIUS: 100, // meters
  MIN_RADIUS: 50,
  MAX_RADIUS: 500,
  ACCURACY_THRESHOLD: 20, // meters
};

// Session Configuration
export const SESSION_CONFIG = {
  CHECK_IN_BUFFER: 15, // minutes before session start
  CHECK_OUT_BUFFER: 30, // minutes after session end
  LATE_THRESHOLD: 10, // minutes
};

// Date & Time Formats
export const DATE_FORMATS = {
  DISPLAY_DATE: 'dd MMM yyyy',
  DISPLAY_TIME: 'HH:mm',
  DISPLAY_DATETIME: 'dd MMM yyyy, HH:mm',
  API_DATE: "yyyy-MM-dd'T'HH:mm:ss'Z'",
};

// Languages
export const LANGUAGES = {
  EN: 'en',
  AR: 'ar',
} as const;

// Default values
export const DEFAULTS = {
  LANGUAGE: LANGUAGES.AR,
  PAGE_SIZE: 20,
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/jpg'],
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/quicktime'],
};

// Status Colors
export const STATUS_COLORS = {
  scheduled: '#3B82F6', // blue
  in_progress: '#F59E0B', // amber
  completed: '#10B981', // green
  cancelled: '#EF4444', // red
  postponed: '#8B5CF6', // purple
} as const;

// Request Status Colors
export const REQUEST_STATUS_COLORS = {
  pending: '#F59E0B', // amber
  approved: '#10B981', // green
  rejected: '#EF4444', // red
} as const;

// Attendance Status Colors
export const ATTENDANCE_STATUS_COLORS = {
  checked_in: '#10B981', // green
  checked_out: '#6B7280', // gray
  absent: '#EF4444', // red
  late: '#F59E0B', // amber
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'خطأ في الاتصال بالإنترنت',
  UNAUTHORIZED: 'جلسة العمل منتهية، يرجى تسجيل الدخول مرة أخرى',
  SERVER_ERROR: 'حدث خطأ في الخادم، يرجى المحاولة مرة أخرى',
  INVALID_CREDENTIALS: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  LOCATION_PERMISSION: 'يجب السماح بالوصول إلى الموقع',
  LOCATION_OUT_OF_RANGE: 'أنت خارج نطاق الموقع المحدد',
  CAMERA_PERMISSION: 'يجب السماح بالوصول إلى الكاميرا',
  MEDIA_LIBRARY_PERMISSION: 'يجب السماح بالوصول إلى معرض الصور',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'تم تسجيل الدخول بنجاح',
  LOGOUT_SUCCESS: 'تم تسجيل الخروج بنجاح',
  CHECK_IN_SUCCESS: 'تم تسجيل الحضور بنجاح',
  CHECK_OUT_SUCCESS: 'تم تسجيل المغادرة بنجاح',
  REPORT_SUBMITTED: 'تم إرسال التقرير بنجاح',
  REQUEST_SUBMITTED: 'تم إرسال الطلب بنجاح',
  PROFILE_UPDATED: 'تم تحديث الملف الشخصي بنجاح',
} as const;
