/**
 * useOfflineSync Hook
 * Provides offline queue functionality for critical operations
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, AppStateStatus } from "react-native";
import { apiClient } from "../api/apiClient";

const OFFLINE_QUEUE_KEY = "@offline:queue:v2";
const MAX_RETRIES = 3;

export interface OfflineRequest {
  id: string;
  type: "CHECK_IN" | "CHECK_OUT" | "SUBMIT_REPORT" | "CHANGE_REQUEST";
  endpoint: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  data: any;
  timestamp: number;
  retries: number;
  priority: "high" | "medium" | "low";
}

interface OfflineSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  queueLength: number;
  lastSyncTime: number | null;
}

export const useOfflineSync = () => {
  const [state, setState] = useState<OfflineSyncState>({
    isOnline: true,
    isSyncing: false,
    queueLength: 0,
    lastSyncTime: null,
  });

  const appState = useRef(AppState.currentState);
  const syncInProgress = useRef(false);

  /**
   * Check network status
   */
  const checkNetworkStatus = useCallback(async (): Promise<boolean> => {
    try {
      const networkState = await Network.getNetworkStateAsync();
      const isOnline = networkState.isConnected ?? false;
      setState((prev) => ({ ...prev, isOnline }));
      return isOnline;
    } catch {
      return false;
    }
  }, []);

  /**
   * Get queue from storage
   */
  const getQueue = useCallback(async (): Promise<OfflineRequest[]> => {
    try {
      const data = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }, []);

  /**
   * Save queue to storage
   */
  const saveQueue = useCallback(
    async (queue: OfflineRequest[]): Promise<void> => {
      try {
        await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        setState((prev) => ({ ...prev, queueLength: queue.length }));
      } catch (error) {
        console.error("Error saving offline queue:", error);
      }
    },
    [],
  );

  /**
   * Add request to queue
   */
  const enqueue = useCallback(
    async (
      request: Omit<OfflineRequest, "id" | "timestamp" | "retries">,
    ): Promise<string> => {
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const queuedRequest: OfflineRequest = {
        ...request,
        id,
        timestamp: Date.now(),
        retries: 0,
      };

      const queue = await getQueue();
      queue.push(queuedRequest);
      await saveQueue(queue);

      console.log(`[OfflineQueue] Enqueued: ${request.type} (${id})`);
      return id;
    },
    [getQueue, saveQueue],
  );

  /**
   * Remove request from queue
   */
  const dequeue = useCallback(
    async (id: string): Promise<void> => {
      const queue = await getQueue();
      const filtered = queue.filter((r) => r.id !== id);
      await saveQueue(filtered);
    },
    [getQueue, saveQueue],
  );

  /**
   * Execute a single request
   */
  const executeRequest = useCallback(
    async (request: OfflineRequest): Promise<boolean> => {
      try {
        const config: any = {
          method: request.method,
          url: request.endpoint,
        };

        if (request.data) {
          config.data = request.data;
        }

        await apiClient.request(config);
        console.log(`[OfflineQueue] Success: ${request.type} (${request.id})`);
        return true;
      } catch (error: any) {
        console.error(
          `[OfflineQueue] Failed: ${request.type} (${request.id})`,
          error.message,
        );

        // Don't retry if it's a 4xx error (client error)
        if (error.status >= 400 && error.status < 500 && error.status !== 408) {
          console.log(
            `[OfflineQueue] Removing due to client error (${error.status})`,
          );
          return true; // Return true to remove from queue
        }

        return false;
      }
    },
    [],
  );

  /**
   * Sync all queued requests
   */
  const syncQueue = useCallback(async (): Promise<{
    success: number;
    failed: number;
  }> => {
    if (syncInProgress.current) {
      return { success: 0, failed: 0 };
    }

    const isOnline = await checkNetworkStatus();
    if (!isOnline) {
      return { success: 0, failed: 0 };
    }

    syncInProgress.current = true;
    setState((prev) => ({ ...prev, isSyncing: true }));

    let success = 0;
    let failed = 0;

    try {
      const queue = await getQueue();

      if (queue.length === 0) {
        return { success: 0, failed: 0 };
      }

      console.log(`[OfflineQueue] Syncing ${queue.length} requests...`);

      // Sort by priority and timestamp
      const sortedQueue = [...queue].sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return a.timestamp - b.timestamp;
      });

      for (const request of sortedQueue) {
        const isSuccess = await executeRequest(request);

        if (isSuccess) {
          await dequeue(request.id);
          success++;
        } else {
          request.retries++;

          if (request.retries >= MAX_RETRIES) {
            await dequeue(request.id);
            failed++;
            console.error(
              `[OfflineQueue] ${request.type} removed after ${MAX_RETRIES} retries`,
            );
          } else {
            // Update retry count in queue
            const currentQueue = await getQueue();
            const idx = currentQueue.findIndex((r) => r.id === request.id);
            if (idx !== -1) {
              currentQueue[idx].retries = request.retries;
              await saveQueue(currentQueue);
            }
          }
        }
      }

      setState((prev) => ({
        ...prev,
        lastSyncTime: Date.now(),
      }));

      if (success > 0 || failed > 0) {
        console.log(
          `[OfflineQueue] Sync complete: ${success} success, ${failed} failed`,
        );
      }

      return { success, failed };
    } finally {
      syncInProgress.current = false;
      setState((prev) => ({ ...prev, isSyncing: false }));
    }
  }, [checkNetworkStatus, getQueue, saveQueue, executeRequest, dequeue]);

  /**
   * Queue Check-In request
   */
  const queueCheckIn = useCallback(
    async (data: {
      sessionId: string | number;
      location: { latitude: number; longitude: number };
      timestamp: string;
    }): Promise<string> => {
      return enqueue({
        type: "CHECK_IN",
        endpoint: "/trainer/attendance",
        method: "POST",
        data: {
          session_id: data.sessionId,
          check_in_location: data.location,
          check_in_time: data.timestamp,
        },
        priority: "high",
      });
    },
    [enqueue],
  );

  /**
   * Queue Check-Out request
   */
  const queueCheckOut = useCallback(
    async (data: {
      attendanceId: string | number;
      location: { latitude: number; longitude: number };
      timestamp: string;
    }): Promise<string> => {
      return enqueue({
        type: "CHECK_OUT",
        endpoint: `/trainer/attendance/${data.attendanceId}`,
        method: "PUT",
        data: {
          check_out_location: data.location,
          check_out_time: data.timestamp,
        },
        priority: "high",
      });
    },
    [enqueue],
  );

  /**
   * Queue Session Report
   */
  const queueSessionReport = useCallback(
    async (data: {
      sessionId: string;
      notes: string;
      images?: any[];
    }): Promise<string> => {
      return enqueue({
        type: "SUBMIT_REPORT",
        endpoint: "/admin/session-report",
        method: "POST",
        data: {
          session_id: data.sessionId,
          notes: data.notes,
          images: data.images,
        },
        priority: "medium",
      });
    },
    [enqueue],
  );

  /**
   * Initialize: Check network and queue length
   */
  useEffect(() => {
    const init = async () => {
      await checkNetworkStatus();
      const queue = await getQueue();
      setState((prev) => ({ ...prev, queueLength: queue.length }));
    };
    init();
  }, [checkNetworkStatus, getQueue]);

  /**
   * Network polling
   */
  useEffect(() => {
    const interval = setInterval(async () => {
      const wasOffline = !state.isOnline;
      const isNowOnline = await checkNetworkStatus();

      // Sync when coming back online
      if (wasOffline && isNowOnline) {
        console.log("[OfflineQueue] Back online, starting sync...");
        const result = await syncQueue();

        if (result.success > 0) {
          Alert.alert(
            "تمت المزامنة",
            `تم إرسال ${result.success} طلب محفوظ بنجاح`,
            [{ text: "حسناً" }],
          );
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [state.isOnline, checkNetworkStatus, syncQueue]);

  /**
   * Sync on app foreground
   */
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      async (nextAppState: AppStateStatus) => {
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === "active"
        ) {
          // App came to foreground
          const isOnline = await checkNetworkStatus();
          if (isOnline) {
            syncQueue();
          }
        }
        appState.current = nextAppState;
      },
    );

    return () => subscription.remove();
  }, [checkNetworkStatus, syncQueue]);

  return {
    // State
    isOnline: state.isOnline,
    isSyncing: state.isSyncing,
    queueLength: state.queueLength,
    lastSyncTime: state.lastSyncTime,

    // Actions
    checkNetworkStatus,
    syncQueue,
    enqueue,
    getQueue,

    // Specialized queue functions
    queueCheckIn,
    queueCheckOut,
    queueSessionReport,
  };
};

export default useOfflineSync;
