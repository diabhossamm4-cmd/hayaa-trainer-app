/**
 * API Cache Utility
 * Provides caching for API responses with TTL support
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const CACHE_PREFIX = "@cache:";
const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface CacheConfig {
  ttl?: number; // Time to live in milliseconds
  forceRefresh?: boolean;
}

/**
 * Cache keys for different API endpoints
 */
export const CACHE_KEYS = {
  // Sessions
  SESSIONS_LIST: "sessions:list",
  SESSIONS_TODAY: "sessions:today",
  SESSIONS_UPCOMING: "sessions:upcoming",
  SESSION_DETAIL: (id: string) => `sessions:${id}`,

  // Trainer Requests
  TRAINER_REQUESTS: "trainer:requests",
  TRAINER_REQUEST_DETAIL: (id: string) => `trainer:requests:${id}`,

  // Profile
  PROFILE: "profile",

  // Trainers
  TRAINERS_LIST: "trainers:list",
  TRAINER_DETAIL: (id: string) => `trainers:${id}`,

  // Facilities
  FACILITIES_LIST: "facilities:list",

  // Skills
  SKILLS_LIST: "skills:list",
} as const;

/**
 * Cache TTL configurations (in milliseconds)
 */
export const CACHE_TTL = {
  SHORT: 1 * 60 * 1000, // 1 minute
  MEDIUM: 5 * 60 * 1000, // 5 minutes
  LONG: 15 * 60 * 1000, // 15 minutes
  VERY_LONG: 60 * 60 * 1000, // 1 hour
} as const;

export const apiCache = {
  /**
   * Get cached data
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const cacheKey = CACHE_PREFIX + key;
      const cached = await AsyncStorage.getItem(cacheKey);

      if (!cached) return null;

      const entry: CacheEntry<T> = JSON.parse(cached);
      const now = Date.now();

      // Check if cache is expired
      if (now - entry.timestamp > entry.ttl) {
        await this.remove(key);
        return null;
      }

      return entry.data;
    } catch (error) {
      console.error("Cache get error:", error);
      return null;
    }
  },

  /**
   * Set cached data
   */
  async set<T>(key: string, data: T, ttl: number = DEFAULT_TTL): Promise<void> {
    try {
      const cacheKey = CACHE_PREFIX + key;
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        ttl,
      };

      await AsyncStorage.setItem(cacheKey, JSON.stringify(entry));
    } catch (error) {
      console.error("Cache set error:", error);
    }
  },

  /**
   * Remove cached data
   */
  async remove(key: string): Promise<void> {
    try {
      const cacheKey = CACHE_PREFIX + key;
      await AsyncStorage.removeItem(cacheKey);
    } catch (error) {
      console.error("Cache remove error:", error);
    }
  },

  /**
   * Clear all cache
   */
  async clear(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter((k) => k.startsWith(CACHE_PREFIX));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error("Cache clear error:", error);
    }
  },

  /**
   * Clear cache by pattern
   */
  async clearByPattern(pattern: string): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const matchingKeys = keys.filter(
        (k) => k.startsWith(CACHE_PREFIX) && k.includes(pattern),
      );
      await AsyncStorage.multiRemove(matchingKeys);
    } catch (error) {
      console.error("Cache clear by pattern error:", error);
    }
  },

  /**
   * Get or fetch data with caching
   */
  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    config: CacheConfig = {},
  ): Promise<T> {
    const { ttl = DEFAULT_TTL, forceRefresh = false } = config;

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = await this.get<T>(key);
      if (cached !== null) {
        return cached;
      }
    }

    // Fetch fresh data
    const data = await fetcher();

    // Store in cache
    await this.set(key, data, ttl);

    return data;
  },

  /**
   * Invalidate related caches when data changes
   */
  async invalidateRelated(
    type: "sessions" | "requests" | "profile",
  ): Promise<void> {
    switch (type) {
      case "sessions":
        await this.clearByPattern("sessions:");
        break;
      case "requests":
        await this.clearByPattern("trainer:requests");
        break;
      case "profile":
        await this.remove(CACHE_KEYS.PROFILE);
        break;
    }
  },

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{ count: number; keys: string[] }> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter((k) => k.startsWith(CACHE_PREFIX));
      return {
        count: cacheKeys.length,
        keys: cacheKeys.map((k) => k.replace(CACHE_PREFIX, "")),
      };
    } catch (error) {
      console.error("Cache stats error:", error);
      return { count: 0, keys: [] };
    }
  },
};

export default apiCache;
