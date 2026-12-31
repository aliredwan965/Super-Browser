import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { DownloadItem } from '@/types/browser';
import { extractFileNameFromUrl } from '@/lib/utils';

export interface StartDownloadOptions {
  url: string;
  fileName?: string;
  threadCount?: number;
  speedLimitKbps?: number;
}

export interface GlobalDownloadSettings {
  defaultThreads: number;
  speedLimitKbps: number;
  autoRetry: boolean;
}

export interface TurboDownloaderPlugin {
  startDownload(options: StartDownloadOptions): Promise<{ download: DownloadItem }>;
  pauseDownload(options: { id: string }): Promise<void>;
  resumeDownload(options: { id: string }): Promise<void>;
  cancelDownload(options: { id: string; deleteFile?: boolean }): Promise<void>;
  listDownloads(): Promise<{ downloads: DownloadItem[] }>;
  setGlobalSettings(options: GlobalDownloadSettings): Promise<void>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  openDownloadedFile(options: { id: string }): Promise<void>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (data: { downloads: DownloadItem[] }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'downloadStateChanged',
    listenerFunc: (data: { download: DownloadItem }) => void
  ): Promise<PluginListenerHandle>;
}

const NativeTurboDownloader = registerPlugin<TurboDownloaderPlugin>('TurboDownloader');

/**
 * Web preview fallback engine simulating 8-16 HTTP Range chunks so UI telemetry,
 * NumberFlow counters, pause/resume persistence, and speed limiter work identically
 * outside Android. On Android APK, delegates 100% to the Kotlin ForegroundService plugin.
 */
class WebFallbackTurboDownloader implements TurboDownloaderPlugin {
  private downloads: Map<string, DownloadItem> = new Map();
  private listeners: Set<(data: { downloads: DownloadItem[] }) => void> = new Set();
  private stateListeners: Set<(data: { download: DownloadItem }) => void> = new Set();
  private timer: number | null = null;
  private storageKey = 'super_broswer_web_downloads_v1';
  private globalSpeedLimitKbps = 0;

  constructor() {
    this.hydrate();
  }

  private hydrate() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as DownloadItem[];
        parsed.forEach((item) => {
          this.downloads.set(item.id, {
            ...item,
            status: item.status === 'downloading' ? 'paused' : item.status,
            speedBytesPerSec: 0,
            activeThreads: 0,
          });
        });
      }
    } catch {
      // ignore corrupted storage
    }
  }

  private persist() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(Array.from(this.downloads.values())));
    } catch {
      // ignore quota errors
    }
  }

  private emitProgress() {
    const list = Array.from(this.downloads.values()).sort((a, b) => b.createdAt - a.createdAt);
    this.listeners.forEach((fn) => fn({ downloads: list }));
  }

  private ensureTicker() {
    if (this.timer !== null) return;
    this.timer = window.setInterval(() => {
      let hasActive = false;
      this.downloads.forEach((item, id) => {
        if (item.status !== 'downloading') return;
        hasActive = true;
        const limitBytes =
          (item.speedLimitKbps || this.globalSpeedLimitKbps) > 0
            ? (item.speedLimitKbps || this.globalSpeedLimitKbps) * 1024
            : (4.2 + item.threadCount * 0.45) * 1024 * 1024;
        const jitter = 0.84 + Math.random() * 0.32;
        const speed = Math.round(limitBytes * jitter);
        const tickBytes = Math.round(speed * 0.4);
        const nextChunks = [...item.chunks];
        const perChunkDelta = (tickBytes / item.totalBytes) * 100 * nextChunks.length;

        let activeCount = 0;
        for (let i = 0; i < nextChunks.length; i++) {
          if (nextChunks[i] < 100) {
            const variance = 0.7 + Math.random() * 0.6;
            nextChunks[i] = Math.min(100, nextChunks[i] + perChunkDelta * variance * 0.14);
            if (nextChunks[i] < 100) activeCount++;
          }
        }

        const avgPct =
          nextChunks.reduce((acc, v) => acc + v, 0) / Math.max(1, nextChunks.length);
        const downloaded = Math.min(item.totalBytes, Math.round((avgPct / 100) * item.totalBytes));
        const remaining = Math.max(0, item.totalBytes - downloaded);
        const eta = speed > 0 ? Math.ceil(remaining / speed) : 0;

        const isDone = downloaded >= item.totalBytes || nextChunks.every((c) => c >= 100);
        const updated: DownloadItem = {
          ...item,
          downloadedBytes: isDone ? item.totalBytes : downloaded,
          chunks: isDone ? nextChunks.map(() => 100) : nextChunks,
          speedBytesPerSec: isDone ? 0 : speed,
          etaSeconds: isDone ? 0 : eta,
          activeThreads: isDone ? 0 : Math.max(1, activeCount),
          status: isDone ? 'completed' : 'downloading',
        };
        this.downloads.set(id, updated);
        if (isDone) {
          this.stateListeners.forEach((fn) => fn({ download: updated }));
        }
      });

      this.persist();
      this.emitProgress();

      if (!hasActive && this.timer !== null) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
    }, 400);
  }

  async startDownload(options: StartDownloadOptions): Promise<{ download: DownloadItem }> {
    const threads = Math.max(8, Math.min(16, options.threadCount ?? 12));
    const id = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fileName = options.fileName?.trim() || extractFileNameFromUrl(options.url);
    const totalBytes = Math.round((45 + Math.random() * 140) * 1024 * 1024);

    const download: DownloadItem = {
      id,
      url: options.url,
      fileName,
      filePath: `Downloads/SuperBroswer/${fileName}`,
      totalBytes,
      downloadedBytes: 0,
      speedBytesPerSec: 0,
      etaSeconds: 0,
      threadCount: threads,
      activeThreads: threads,
      speedLimitKbps: options.speedLimitKbps ?? this.globalSpeedLimitKbps,
      status: 'downloading',
      chunks: Array.from({ length: threads }, () => 0),
      createdAt: Date.now(),
      supportsRanges: true,
    };

    this.downloads.set(id, download);
    this.persist();
    this.stateListeners.forEach((fn) => fn({ download }));
    this.emitProgress();
    this.ensureTicker();
    return { download };
  }

  async pauseDownload(options: { id: string }): Promise<void> {
    const item = this.downloads.get(options.id);
    if (!item) return;
    const updated: DownloadItem = {
      ...item,
      status: 'paused',
      speedBytesPerSec: 0,
      activeThreads: 0,
      etaSeconds: 0,
    };
    this.downloads.set(options.id, updated);
    this.persist();
    this.stateListeners.forEach((fn) => fn({ download: updated }));
    this.emitProgress();
  }

  async resumeDownload(options: { id: string }): Promise<void> {
    const item = this.downloads.get(options.id);
    if (!item || item.status === 'completed') return;
    const updated: DownloadItem = {
      ...item,
      status: 'downloading',
      activeThreads: item.threadCount,
    };
    this.downloads.set(options.id, updated);
    this.persist();
    this.stateListeners.forEach((fn) => fn({ download: updated }));
    this.emitProgress();
    this.ensureTicker();
  }

  async cancelDownload(options: { id: string }): Promise<void> {
    this.downloads.delete(options.id);
    this.persist();
    this.emitProgress();
  }

  async listDownloads(): Promise<{ downloads: DownloadItem[] }> {
    const downloads = Array.from(this.downloads.values()).sort((a, b) => b.createdAt - a.createdAt);
    return { downloads };
  }

  async setGlobalSettings(options: GlobalDownloadSettings): Promise<void> {
    this.globalSpeedLimitKbps = options.speedLimitKbps;
    this.downloads.forEach((item, id) => {
      this.downloads.set(id, { ...item, speedLimitKbps: options.speedLimitKbps });
    });
  }

  async requestNotificationPermission(): Promise<{ granted: boolean }> {
    return { granted: true };
  }

  async openDownloadedFile(options: { id: string }): Promise<void> {
    const item = this.downloads.get(options.id);
    if (item) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
  }

  async addListener(
    eventName: 'downloadProgress' | 'downloadStateChanged',
    listenerFunc: (data: never) => void
  ): Promise<PluginListenerHandle> {
    if (eventName === 'downloadProgress') {
      const fn = listenerFunc as (data: { downloads: DownloadItem[] }) => void;
      this.listeners.add(fn);
      return {
        remove: async () => {
          this.listeners.delete(fn);
        },
      };
    }
    const fn = listenerFunc as (data: { download: DownloadItem }) => void;
    this.stateListeners.add(fn);
    return {
      remove: async () => {
        this.stateListeners.delete(fn);
      },
    };
  }
}

const webFallback = new WebFallbackTurboDownloader();

export const TurboDownloader: TurboDownloaderPlugin = Capacitor.isNativePlatform()
  ? NativeTurboDownloader
  : webFallback;
