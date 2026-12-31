export type ProfileId = 'default' | 'work' | 'isolated';

export interface BrowserProfile {
  id: ProfileId;
  name: string;
  description: string;
  badgeColor: string;
  isolated: boolean;
}

export interface BrowserTab {
  id: string;
  url: string;
  title: string;
  profileId: ProfileId;
  isLoading: boolean;
  progress: number;
  canGoBack: boolean;
  canGoForward: boolean;
  isSleeping: boolean;
  desktopMode: boolean;
  lastActiveAt: number;
  faviconHost?: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  createdAt: number;
}

export type DownloadStatus =
  | 'queued'
  | 'downloading'
  | 'paused'
  | 'completed'
  | 'error'
  | 'cancelled';

export interface DownloadItem {
  id: string;
  url: string;
  fileName: string;
  filePath?: string;
  totalBytes: number;
  downloadedBytes: number;
  speedBytesPerSec: number;
  etaSeconds: number;
  threadCount: number;
  activeThreads: number;
  speedLimitKbps: number; // 0 = unlimited
  status: DownloadStatus;
  chunks: number[]; // per-chunk progress 0..100
  errorMessage?: string;
  createdAt: number;
  supportsRanges: boolean;
}

export interface BrowserSettings {
  adBlockEnabled: boolean;
  defaultThreads: number; // 8..16
  speedLimitKbps: number; // 0 = unlimited
  autoRetryDownloads: boolean;
  clipboardMonitorEnabled: boolean;
  tabSleepingEnabled: boolean;
  tabSleepMinutes: number;
  restoreSessionOnLaunch: boolean;
  searchEngineUrl: string;
  searchEngineLabel: string;
}

export type ActivePanel =
  | 'none'
  | 'tabs'
  | 'bookmarks'
  | 'downloads'
  | 'settings'
  | 'menu'
  | 'add-download'
  | 'profiles';
