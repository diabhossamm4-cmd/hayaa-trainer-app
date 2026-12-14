/**
 * useGPSTracking Hook
 * Hook for managing live GPS tracking data for swimming sessions
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveSessionData, Session, ApiSession, SwimmerStatus } from "../store/types";
import { mapApiSessionToSession } from "../store/types";
import { apiClient } from "../api/apiClient";
import { API_ENDPOINTS } from "../api/apiClient";

interface UseGPSTrackingOptions {
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

interface UseGPSTrackingReturn {
  liveSession: LiveSessionData | null;
  isLoading: boolean;
  error: string | null;
  lastRefresh: Date | null;
  refresh: () => Promise<void>;
  startAutoRefresh: () => void;
  stopAutoRefresh: () => void;
}

// Map Session clients to swimmer tracking (simplified, no real tracking API)
const mapClientsToSwimmers = (session: Session): LiveSessionData | null => {
  if (!session.clients || session.clients.length === 0) return null;
  const swimmers = session.clients.map((c, idx) => {
    const name =
      typeof c.name === "string"
        ? c.name
        : c.name?.ar || c.name?.en || "";
    const initials =
      name
        .split(" ")
        .map((p) => p[0]?.toUpperCase?.() || "")
        .join("")
        .slice(0, 2) || "SW";
    return {
      id: `swimmer-${c.id || idx}`,
      clientId: c.id,
      name,
      initials,
      avatar: c.avatar || c.image,
      location: session.location?.address || "",
      status: "active" as SwimmerStatus,
      distance: 0,
      speed: 0,
      heartRate: 0,
      lastUpdated: new Date(),
    };
  });

  const now = new Date();
  const start = new Date(session.scheduledAt);
  const elapsed = Math.max(
    0,
    Math.floor((now.getTime() - start.getTime()) / 1000),
  );

  return {
    sessionId: session.id,
    isLive: session.status === "in_progress",
    startTime: session.startTime,
    elapsedTime: elapsed,
    facility: session.location
      ? {
          id: session.location.id,
          name: session.location.name,
          address: session.location.address,
          latitude: session.location.latitude,
          longitude: session.location.longitude,
        }
      : null,
    activeSwimmers: swimmers.length,
    totalSwimmers: swimmers.length,
    avgSpeed: 0,
    swimmers,
  };
};

export const useGPSTracking = (
  options: UseGPSTrackingOptions = {},
): UseGPSTrackingReturn => {
  const { autoRefresh = false, refreshInterval = 5000 } = options;

  const [liveSession, setLiveSession] = useState<LiveSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  const fetchLiveSession = useCallback(async () => {
    if (!isMountedRef.current) return;

    setIsLoading(true);
    setError(null);

    try {
      const todayResp: any = await apiClient.get(API_ENDPOINTS.TRAINER_SESSIONS.TODAY);
      const sessions = (todayResp?.data || []) as ApiSession[];
      const mapped: Session[] = sessions.map(mapApiSessionToSession);
      if (mapped.length === 0) {
        setLiveSession(null);
        setLastRefresh(new Date());
        setIsLoading(false);
        return;
      }
      let active = mapped.find((s) => s.status === "in_progress") || mapped.find((s) => s.status === "scheduled") || mapped[0];
      const live = mapClientsToSwimmers(active);
      if (isMountedRef.current) {
        setLiveSession(live);
        setLastRefresh(new Date());
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        setError(err.message || "فشل جلب بيانات التتبع");
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  const refreshData = useCallback(async () => {
    await fetchLiveSession();
  }, [liveSession?.sessionId, fetchLiveSession]);

  const startAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = setInterval(refreshData, refreshInterval);
  }, [refreshData, refreshInterval]);

  const stopAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    isMountedRef.current = true;
    fetchLiveSession();

    return () => {
      isMountedRef.current = false;
      stopAutoRefresh();
    };
  }, [fetchLiveSession, stopAutoRefresh]);

  // Auto refresh setup
  useEffect(() => {
    if (autoRefresh && liveSession) {
      startAutoRefresh();
    } else {
      stopAutoRefresh();
    }

    return () => {
      stopAutoRefresh();
    };
  }, [autoRefresh, liveSession, startAutoRefresh, stopAutoRefresh]);

  return {
    liveSession,
    isLoading,
    error,
    lastRefresh,
    refresh: refreshData,
    startAutoRefresh,
    stopAutoRefresh,
  };
};

export default useGPSTracking;
