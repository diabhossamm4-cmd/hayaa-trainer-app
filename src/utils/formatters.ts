/**
 * Formatting Utilities
 */

import { format, formatDistance, formatRelative, isToday, isTomorrow, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { DATE_FORMATS } from './constants';

/**
 * Get date-fns locale based on language code
 */
export const getLocale = (languageCode: string) => {
  return languageCode === 'ar' ? ar : enUS;
};

/**
 * Format date for display
 */
export const formatDate = (date: string | Date, formatString: string = DATE_FORMATS.DISPLAY_DATE, languageCode: string = 'ar'): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, formatString, { locale: getLocale(languageCode) });
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
};

/**
 * Format time for display
 */
export const formatTime = (date: string | Date, languageCode: string = 'ar'): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, DATE_FORMATS.DISPLAY_TIME, { locale: getLocale(languageCode) });
  } catch (error) {
    console.error('Error formatting time:', error);
    return '';
  }
};

/**
 * Format date and time for display
 */
export const formatDateTime = (date: string | Date, languageCode: string = 'ar'): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, DATE_FORMATS.DISPLAY_DATETIME, { locale: getLocale(languageCode) });
  } catch (error) {
    console.error('Error formatting datetime:', error);
    return '';
  }
};

/**
 * Format relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (date: string | Date, languageCode: string = 'ar'): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return formatDistance(dateObj, new Date(), {
      addSuffix: true,
      locale: getLocale(languageCode)
    });
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return '';
  }
};

/**
 * Format date with relative context (Today, Tomorrow, Yesterday, or date)
 */
export const formatDateWithContext = (date: string | Date, languageCode: string = 'ar'): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;

    if (isToday(dateObj)) {
      return languageCode === 'ar' ? 'اليوم' : 'Today';
    }

    if (isTomorrow(dateObj)) {
      return languageCode === 'ar' ? 'غداً' : 'Tomorrow';
    }

    return formatDate(dateObj, DATE_FORMATS.DISPLAY_DATE, languageCode);
  } catch (error) {
    console.error('Error formatting date with context:', error);
    return '';
  }
};

/**
 * Format phone number
 */
export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');

  // Format as +966 50 123 4567
  if (cleaned.startsWith('966')) {
    const countryCode = cleaned.substring(0, 3);
    const areaCode = cleaned.substring(3, 5);
    const firstPart = cleaned.substring(5, 8);
    const secondPart = cleaned.substring(8);
    return `+${countryCode} ${areaCode} ${firstPart} ${secondPart}`;
  }

  return phone;
};

/**
 * Format duration in minutes to hours and minutes
 */
export const formatDuration = (minutes: number, languageCode: string = 'ar'): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (languageCode === 'ar') {
    if (hours > 0 && mins > 0) {
      return `${hours} ساعة و ${mins} دقيقة`;
    } else if (hours > 0) {
      return `${hours} ساعة`;
    } else {
      return `${mins} دقيقة`;
    }
  } else {
    if (hours > 0 && mins > 0) {
      return `${hours}h ${mins}m`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${mins}m`;
    }
  }
};

/**
 * Format file size
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Format rating (e.g., 4.7 → "4.7 ⭐")
 */
export const formatRating = (rating: number): string => {
  return `${rating.toFixed(1)} ⭐`;
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

/**
 * Capitalize first letter
 */
export const capitalizeFirst = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1);
};
