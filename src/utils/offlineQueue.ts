/**
 * Offline Queue Utility
 * Queues API requests when offline and syncs when back online
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";

const QUEUE_KEY = "@offline:queue";
const MAX_RETRIES = 3;

interface QueuedRequest {
  id: string;
  url: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  data?: any;
  headers?: Record<string, string>;
  timestamp: number;
  retries: number;
  priority: "high" | "medium" | "low";
}

type RequestExecutor = (request: QueuedRequest) => Promise<any>;

class OfflineQueue {
  private isOnline: boolean = true;
  private isSyncing: boolean = false;
  private listeners: ((online: boolean) => void)[] = [];
  private executor: RequestExecutor | null = null;
  private pollingInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.initNetworkListener();
  }

  /**
   * Initialize network state listener using polling (expo-network doesn't have addEventListener)
   */
  private initNetworkListener(): void {
    // Check network state periodically
    this.pollingInterval = setInterval(async () => {
      const wasOffline = !this.isOnline;
      const state = await Network.getNetworkStateAsync();
      this.isOnline = state.isConnected ?? false;

      // Notify listeners only if state changed
      if (wasOffline !== !this.isOnline) {
        this.listeners.forEach((listener) => listener(this.isOnline));

        // Sync queue when coming back online
        if (wasOffline && this.isOnline) {
          this.syncQueue();
        }
      }
    }, 5000); // Check every 5 seconds
  }

  /**
   * Set the request executor function
   */
  setExecutor(executor: RequestExecutor): void {
    this.executor = executor;
  }

  /**
   * Check if device is online
   */
  async checkOnline(): Promise<boolean> {
    const state = await Network.getNetworkStateAsync();
    this.isOnline = state.isConnected ?? false;
    return this.isOnline;
  }

  /**
   * Get current online status
   */
  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  /**
   * Add listener for network state changes
   */
  addListener(listener: (online: boolean) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /**
   * Add request to queue
   */
  async enqueue(
    request: Omit<QueuedRequest, "id" | "timestamp" | "retries">,
  ): Promise<string> {
    const queuedRequest: QueuedRequest = {
      ...request,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retries: 0,
    };

    const queue = await this.getQueue();
    queue.push(queuedRequest);
    await this.saveQueue(queue);

    return queuedRequest.id;
  }

  /**
   * Remove request from queue
   */
  async dequeue(id: string): Promise<void> {
    const queue = await this.getQueue();
    const filtered = queue.filter((r) => r.id !== id);
    await this.saveQueue(filtered);
  }

  /**
   * Get all queued requests
   */
  async getQueue(): Promise<QueuedRequest[]> {
    try {
      const data = await AsyncStorage.getItem(QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error getting offline queue:", error);
      return [];
    }
  }

  /**
   * Save queue to storage
   */
  private async saveQueue(queue: QueuedRequest[]): Promise<void> {
    try {
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error("Error saving offline queue:", error);
    }
  }

  /**
   * Clear the queue
   */
  async clearQueue(): Promise<void> {
    await AsyncStorage.removeItem(QUEUE_KEY);
  }

  /**
   * Get queue length
   */
  async getQueueLength(): Promise<number> {
    const queue = await this.getQueue();
    return queue.length;
  }

  /**
   * Sync queued requests when online
   */
  async syncQueue(): Promise<{ success: number; failed: number }> {
    if (this.isSyncing || !this.isOnline || !this.executor) {
      return { success: 0, failed: 0 };
    }

    this.isSyncing = true;
    let success = 0;
    let failed = 0;

    try {
      const queue = await this.getQueue();

      // Sort by priority and timestamp
      const sortedQueue = queue.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        return a.timestamp - b.timestamp;
      });

      for (const request of sortedQueue) {
        try {
          await this.executor(request);
          await this.dequeue(request.id);
          success++;
        } catch {
          request.retries++;

          if (request.retries >= MAX_RETRIES) {
            // Remove after max retries
            await this.dequeue(request.id);
            failed++;
            console.error(
              `Request ${request.id} failed after ${MAX_RETRIES} retries`,
            );
          } else {
            // Update retry count
            const currentQueue = await this.getQueue();
            const updated = currentQueue.map((r) =>
              r.id === request.id ? request : r,
            );
            await this.saveQueue(updated);
          }
        }
      }
    } finally {
      this.isSyncing = false;
    }

    return { success, failed };
  }

  /**
   * Check if a specific request type should be queued
   */
  shouldQueue(method: string): boolean {
    // Only queue mutation requests (POST, PUT, DELETE, PATCH)
    // GET requests should just fail or return cached data
    return ["POST", "PUT", "DELETE", "PATCH"].includes(method.toUpperCase());
  }
}

// Export singleton instance
export const offlineQueue = new OfflineQueue();

// Export types
export type { QueuedRequest };

export default offlineQueue;
