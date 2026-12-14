/**
 * Network Status Hook
 * Provides network connectivity state and offline queue status
 */

import { useCallback, useEffect, useState } from "react";
import { offlineQueue } from "../utils/offlineQueue";

interface NetworkStatus {
  isOnline: boolean;
  pendingRequests: number;
  isSyncing: boolean;
}

export function useNetworkStatus() {
  const [status, setStatus] = useState<NetworkStatus>({
    isOnline: true,
    pendingRequests: 0,
    isSyncing: false,
  });

  useEffect(() => {
    // Check initial state
    const checkInitial = async () => {
      const isOnline = await offlineQueue.checkOnline();
      const pendingRequests = await offlineQueue.getQueueLength();
      setStatus((prev) => ({ ...prev, isOnline, pendingRequests }));
    };
    checkInitial();

    // Listen for network changes
    const unsubscribe = offlineQueue.addListener((isOnline) => {
      setStatus((prev) => ({ ...prev, isOnline }));
    });

    return unsubscribe;
  }, []);

  const syncNow = useCallback(async () => {
    if (!status.isOnline) return { success: 0, failed: 0 };

    setStatus((prev) => ({ ...prev, isSyncing: true }));
    const result = await offlineQueue.syncQueue();
    const pendingRequests = await offlineQueue.getQueueLength();
    setStatus((prev) => ({ ...prev, isSyncing: false, pendingRequests }));

    return result;
  }, [status.isOnline]);

  const refreshPendingCount = useCallback(async () => {
    const pendingRequests = await offlineQueue.getQueueLength();
    setStatus((prev) => ({ ...prev, pendingRequests }));
  }, []);

  return {
    ...status,
    syncNow,
    refreshPendingCount,
  };
}

export default useNetworkStatus;
