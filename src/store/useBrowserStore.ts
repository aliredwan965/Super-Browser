import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Clipboard } from '@capacitor/clipboard';
import { StatusBar, Style } from '@capacitor/status-bar';
import type {
  ActivePanel,
  BookmarkItem,
  BrowserProfile,
  BrowserSettings,
  BrowserTab,
  DownloadItem,
  ProfileId,
} from '@/types/browser';
import { NativeBrowser } from '@/plugins/nativeBrowser';
import { TurboDownloader } from '@/plugins/turboDownloader';
import { extractHost, isLikelyDownloadUrl, normalizeInputToUrl } from '@/lib/utils';

const STORAGE_KEYS = {
  TABS: 'super_broswer_tabs_v1',
  ACTIVE_TAB: 'super_broswer_active_tab_v1',
  BOOKMARKS: 'super_broswer_bookmarks_v1',
  SETTINGS: 'super_broswer_settings_v1',
  BLOCKED_COUNT: 'super_broswer_blocked_v1',
};

export const BROWSER_PROFILES: BrowserProfile[] = [
  {
    id: 'default',
    name: 'الملف الأساسي',
    description: 'جلسة التصفح اليومية وحفظ البيانات',
    badgeColor: '#F59E0B',
    isolated: false,
  },
  {
    id: 'work',
    name: 'ملف العمل',
    description: 'حسابات العمل والمشاريع منفصلة',
    badgeColor: '#38BDF8',
    isolated: true,
  },
  {
    id: 'isolated',
    name: 'حاوية معزولة',
    description: 'ملفات تعريف ارتباط معزولة وسريعة المسح',
    badgeColor: '#22C55E',
    isolated: true,
  },
];

const DEFAULT_SETTINGS: BrowserSettings = {
  adBlockEnabled: true,
  defaultThreads: 12,
  speedLimitKbps: 0,
  autoRetryDownloads: true,
  clipboardMonitorEnabled: true,
  tabSleepingEnabled: true,
  tabSleepMinutes: 5,
  restoreSessionOnLaunch: true,
  searchEngineUrl: 'https://www.google.ps/search?q=',
  searchEngineLabel: 'google.ps',
};

const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { id: 'bm_google_ps', title: 'Google فلسطين', url: 'https://www.google.ps', createdAt: 1 },
  { id: 'bm_github', title: 'GitHub', url: 'https://github.com', createdAt: 2 },
  { id: 'bm_youtube', title: 'YouTube', url: 'https://m.youtube.com', createdAt: 3 },
  { id: 'bm_wiki', title: 'ويكيبيديا العربية', url: 'https://ar.wikipedia.org', createdAt: 4 },
  { id: 'bm_archive', title: 'Internet Archive', url: 'https://archive.org', createdAt: 5 },
];

function createTab(url = 'about:newtab', profileId: ProfileId = 'default'): BrowserTab {
  const isNewTab = url === 'about:newtab';
  return {
    id: `tab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    url,
    title: isNewTab ? 'علامة تبويب جديدة' : extractHost(url),
    profileId,
    isLoading: !isNewTab,
    progress: isNewTab ? 0 : 12,
    canGoBack: false,
    canGoForward: false,
    isSleeping: false,
    desktopMode: false,
    lastActiveAt: Date.now(),
    faviconHost: isNewTab ? undefined : extractHost(url),
  };
}

function loadSettings(): BrowserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<BrowserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialTabs(restoreSession: boolean): BrowserTab[] {
  if (!restoreSession) return [createTab()];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TABS);
    if (!raw) return [createTab()];
    const parsed = JSON.parse(raw) as BrowserTab[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [createTab()];
    return parsed.map((t) => ({
      ...t,
      isLoading: false,
      progress: 0,
    }));
  } catch {
    return [createTab()];
  }
}

function loadInitialBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    if (!raw) return DEFAULT_BOOKMARKS;
    const parsed = JSON.parse(raw) as BookmarkItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BOOKMARKS;
  } catch {
    return DEFAULT_BOOKMARKS;
  }
}

export function useBrowserStore() {
  const [settings, setSettings] = useState<BrowserSettings>(() => loadSettings());
  const [tabs, setTabs] = useState<BrowserTab[]>(() =>
    loadInitialTabs(loadSettings().restoreSessionOnLaunch)
  );
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB);
    const initialTabs = loadInitialTabs(loadSettings().restoreSessionOnLaunch);
    if (saved && initialTabs.some((t) => t.id === saved)) return saved;
    return initialTabs[0].id;
  });
  const [activeProfile, setActiveProfile] = useState<ProfileId>('default');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadInitialBookmarks());
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');
  const [blockedAdsCount, setBlockedAdsCount] = useState<number>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.BLOCKED_COUNT);
    return raw ? Number(raw) || 0 : 0;
  });
  const [clipboardUrl, setClipboardUrl] = useState<string | null>(null);
  const [prefillDownloadUrl, setPrefillDownloadUrl] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dismissedClipboardRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Persist session state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TABS, JSON.stringify(tabs));
      localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, activeTabId);
    } catch {
      // ignore
    }
  }, [tabs, activeTabId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BLOCKED_COUNT, String(blockedAdsCount));
    } catch {
      // ignore
    }
  }, [blockedAdsCount]);

  // Configure native status bar & initial downloader / browser settings
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
      StatusBar.setBackgroundColor({ color: '#121417' }).catch(() => undefined);
      TurboDownloader.requestNotificationPermission().catch(() => undefined);
    }
    NativeBrowser.setAdBlockEnabled({ enabled: settings.adBlockEnabled }).catch(() => undefined);
    TurboDownloader.setGlobalSettings({
      defaultThreads: settings.defaultThreads,
      speedLimitKbps: settings.speedLimitKbps,
      autoRetry: settings.autoRetryDownloads,
    }).catch(() => undefined);
    TurboDownloader.listDownloads()
      .then(({ downloads: list }) => setDownloads(list))
      .catch(() => undefined);
  }, []);

  // Sync ad-blocker toggle to native layer
  useEffect(() => {
    NativeBrowser.setAdBlockEnabled({ enabled: settings.adBlockEnabled }).catch(() => undefined);
  }, [settings.adBlockEnabled]);

  // Sync downloader settings to native layer
  useEffect(() => {
    TurboDownloader.setGlobalSettings({
      defaultThreads: settings.defaultThreads,
      speedLimitKbps: settings.speedLimitKbps,
      autoRetry: settings.autoRetryDownloads,
    }).catch(() => undefined);
  }, [settings.defaultThreads, settings.speedLimitKbps, settings.autoRetryDownloads]);

  // Sync native WebView visibility whenever panels open/close or active tab switches to/from about:newtab
  useEffect(() => {
    const shouldShowWebView =
      activePanel === 'none' &&
      Boolean(activeTab) &&
      activeTab.url !== 'about:newtab' &&
      !activeTab.isSleeping;

    NativeBrowser.setVisible({ visible: shouldShowWebView }).catch(() => undefined);
  }, [activePanel, activeTab]);

  // Subscribe to native download telemetry & native WebView events
  useEffect(() => {
    let mounted = true;
    const handles: Array<Promise<{ remove: () => Promise<void> }>> = [];

    handles.push(
      TurboDownloader.addListener('downloadProgress', ({ downloads: list }) => {
        if (mounted) setDownloads(list);
      })
    );

    handles.push(
      TurboDownloader.addListener('downloadStateChanged', ({ download }) => {
        if (!mounted) return;
        setDownloads((prev) => {
          const exists = prev.some((d) => d.id === download.id);
          if (!exists) return [download, ...prev];
          return prev.map((d) => (d.id === download.id ? download : d));
        });
        if (download.status === 'completed') {
          showToast(`اكتمل تنزيل ${download.fileName}`);
        }
      })
    );

    handles.push(
      NativeBrowser.addListener('pageStarted', ({ tabId, url }) => {
        if (!mounted) return;
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  url,
                  isLoading: true,
                  progress: 15,
                  faviconHost: extractHost(url),
                }
              : t
          )
        );
      })
    );

    handles.push(
      NativeBrowser.addListener('progressChanged', ({ tabId, progress }) => {
        if (!mounted) return;
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? { ...t, progress, isLoading: progress < 100 }
              : t
          )
        );
      })
    );

    handles.push(
      NativeBrowser.addListener('titleChanged', ({ tabId, title }) => {
        if (!mounted) return;
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, title: title || t.title } : t))
        );
      })
    );

    handles.push(
      NativeBrowser.addListener('pageFinished', ({ tabId, url, title, canGoBack, canGoForward }) => {
        if (!mounted) return;
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId
              ? {
                  ...t,
                  url,
                  title: title || extractHost(url),
                  isLoading: false,
                  progress: 100,
                  canGoBack,
                  canGoForward,
                  faviconHost: extractHost(url),
                }
              : t
          )
        );
      })
    );

    handles.push(
      NativeBrowser.addListener('adBlocked', ({ totalBlocked }) => {
        if (mounted) setBlockedAdsCount((prev) => Math.max(prev + 1, totalBlocked));
      })
    );

    handles.push(
      NativeBrowser.addListener('downloadIntercepted', ({ url, fileName }) => {
        if (!mounted) return;
        TurboDownloader.startDownload({
          url,
          fileName,
          threadCount: settings.defaultThreads,
          speedLimitKbps: settings.speedLimitKbps,
        })
          .then(() => {
            showToast(`بدأ التنزيل السريع: ${fileName}`);
          })
          .catch(() => undefined);
      })
    );

    return () => {
      mounted = false;
      handles.forEach((h) => h.then((handle) => handle.remove()).catch(() => undefined));
    };
  }, [settings.defaultThreads, settings.speedLimitKbps, showToast]);

  // Clipboard URL monitoring
  const checkClipboardForUrl = useCallback(async () => {
    if (!settings.clipboardMonitorEnabled) return;
    try {
      const { value } = await Clipboard.read();
      if (value && isLikelyDownloadUrl(value) && value !== dismissedClipboardRef.current) {
        setClipboardUrl(value.trim());
      }
    } catch {
      // Clipboard permission may not be granted on web
    }
  }, [settings.clipboardMonitorEnabled]);

  useEffect(() => {
    if (!settings.clipboardMonitorEnabled) {
      setClipboardUrl(null);
      return;
    }
    checkClipboardForUrl();
    const listenerPromise = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) checkClipboardForUrl();
    });
    const onFocus = () => checkClipboardForUrl();
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      listenerPromise.then((l) => l.remove()).catch(() => undefined);
    };
  }, [settings.clipboardMonitorEnabled, checkClipboardForUrl]);

  // Automatic Tab Sleeping timer for inactive background tabs
  useEffect(() => {
    if (!settings.tabSleepingEnabled) return;
    const interval = window.setInterval(() => {
      const thresholdMs = settings.tabSleepMinutes * 60 * 1000;
      const now = Date.now();
      setTabs((prev) =>
        prev.map((t) => {
          if (
            t.id !== activeTabId &&
            !t.isSleeping &&
            t.url !== 'about:newtab' &&
            now - t.lastActiveAt >= thresholdMs
          ) {
            NativeBrowser.sleepTab({ tabId: t.id }).catch(() => undefined);
            return { ...t, isSleeping: true, isLoading: false };
          }
          return t;
        })
      );
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [settings.tabSleepingEnabled, settings.tabSleepMinutes, activeTabId]);

  // Actions
  const navigateTo = useCallback(
    (rawInput: string, targetTabId?: string) => {
      const id = targetTabId ?? activeTabId;
      const resolved = normalizeInputToUrl(rawInput, settings.searchEngineUrl);
      const isNewTab = resolved === 'about:newtab';

      setTabs((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                url: resolved,
                title: isNewTab ? 'علامة تبويب جديدة' : extractHost(resolved),
                isLoading: !isNewTab,
                progress: isNewTab ? 0 : 18,
                isSleeping: false,
                lastActiveAt: Date.now(),
                faviconHost: isNewTab ? undefined : extractHost(resolved),
              }
            : t
        )
      );

      setActivePanel('none');

      if (!isNewTab) {
        const tab = tabs.find((t) => t.id === id);
        NativeBrowser.openTab({
          tabId: id,
          url: resolved,
          profileId: tab?.profileId ?? activeProfile,
          desktopMode: tab?.desktopMode ?? false,
        }).catch(() => undefined);
        NativeBrowser.navigate({ tabId: id, url: resolved }).catch(() => undefined);
        NativeBrowser.setVisible({ visible: true }).catch(() => undefined);

        // On non-native web preview, simulate smooth progress completion
        if (!Capacitor.isNativePlatform()) {
          window.setTimeout(() => {
            setTabs((prev) =>
              prev.map((t) =>
                t.id === id
                  ? { ...t, progress: 100, isLoading: false, canGoBack: true }
                  : t
              )
            );
          }, 550);
        }
      } else {
        NativeBrowser.setVisible({ visible: false }).catch(() => undefined);
      }
    },
    [activeTabId, activeProfile, settings.searchEngineUrl, tabs]
  );

  const openNewTab = useCallback(
    (url = 'about:newtab', profileId?: ProfileId) => {
      const profile = profileId ?? activeProfile;
      const newTab = createTab(url, profile);
      setTabs((prev) => [newTab, ...prev]);
      setActiveTabId(newTab.id);
      setActiveProfile(profile);
      setActivePanel('none');
      if (url !== 'about:newtab') {
        NativeBrowser.openTab({
          tabId: newTab.id,
          url,
          profileId: profile,
          desktopMode: false,
        }).catch(() => undefined);
        NativeBrowser.setVisible({ visible: true }).catch(() => undefined);
      } else {
        NativeBrowser.setVisible({ visible: false }).catch(() => undefined);
      }
    },
    [activeProfile]
  );

  const selectTab = useCallback(
    (tabId: string) => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target) return;
      setActiveTabId(tabId);
      setActiveProfile(target.profileId);
      setActivePanel('none');
      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? { ...t, isSleeping: false, lastActiveAt: Date.now() }
            : t
        )
      );
      if (target.url !== 'about:newtab') {
        if (target.isSleeping) {
          NativeBrowser.openTab({
            tabId: target.id,
            url: target.url,
            profileId: target.profileId,
            desktopMode: target.desktopMode,
          }).catch(() => undefined);
        } else {
          NativeBrowser.switchTab({ tabId: target.id }).catch(() => undefined);
        }
        NativeBrowser.setVisible({ visible: true }).catch(() => undefined);
      } else {
        NativeBrowser.setVisible({ visible: false }).catch(() => undefined);
      }
    },
    [tabs]
  );

  const closeTab = useCallback(
    (tabId: string) => {
      NativeBrowser.closeTab({ tabId }).catch(() => undefined);
      setTabs((prev) => {
        const remaining = prev.filter((t) => t.id !== tabId);
        if (remaining.length === 0) {
          const fresh = createTab('about:newtab', activeProfile);
          setActiveTabId(fresh.id);
          return [fresh];
        }
        if (tabId === activeTabId) {
          setActiveTabId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeTabId, activeProfile]
  );

  const reorderTabs = useCallback((oldIndex: number, newIndex: number) => {
    setTabs((prev) => {
      if (oldIndex < 0 || newIndex < 0 || oldIndex >= prev.length || newIndex >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(oldIndex, 1);
      next.splice(newIndex, 0, moved);
      return next;
    });
  }, []);

  const sleepInactiveTabs = useCallback(() => {
    let slept = 0;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId && !t.isSleeping && t.url !== 'about:newtab') {
          slept++;
          NativeBrowser.sleepTab({ tabId: t.id }).catch(() => undefined);
          return { ...t, isSleeping: true, isLoading: false };
        }
        return t;
      })
    );
    showToast(
      slept > 0
        ? `تم تنويم ${slept} علامات تبويب لتوفير الذاكرة`
        : 'لا توجد تبويبات خلفية نشطة للتنويم'
    );
  }, [activeTabId, showToast]);

  const goBack = useCallback(async () => {
    if (!activeTab) return false;
    if (activeTab.url === 'about:newtab') return false;
    if (Capacitor.isNativePlatform()) {
      const { navigated } = await NativeBrowser.goBack({ tabId: activeTab.id });
      if (navigated) return true;
    }
    navigateTo('about:newtab', activeTab.id);
    return true;
  }, [activeTab, navigateTo]);

  const goForward = useCallback(async () => {
    if (!activeTab) return;
    await NativeBrowser.goForward({ tabId: activeTab.id });
  }, [activeTab]);

  const reloadOrStop = useCallback(() => {
    if (!activeTab || activeTab.url === 'about:newtab') return;
    if (activeTab.isLoading) {
      NativeBrowser.stopLoading({ tabId: activeTab.id }).catch(() => undefined);
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, isLoading: false, progress: 0 } : t))
      );
    } else {
      NativeBrowser.reload({ tabId: activeTab.id }).catch(() => undefined);
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, isLoading: true, progress: 20 } : t))
      );
      if (!Capacitor.isNativePlatform()) {
        window.setTimeout(() => {
          setTabs((prev) =>
            prev.map((t) => (t.id === activeTab.id ? { ...t, isLoading: false, progress: 100 } : t))
          );
        }, 450);
      }
    }
  }, [activeTab]);

  const toggleDesktopMode = useCallback(() => {
    if (!activeTab) return;
    const nextMode = !activeTab.desktopMode;
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, desktopMode: nextMode } : t))
    );
    NativeBrowser.setDesktopMode({ tabId: activeTab.id, enabled: nextMode }).catch(() => undefined);
    showToast(nextMode ? 'تم تفعيل وضع سطح المكتب' : 'تم العودة لوضع الهاتف');
  }, [activeTab, showToast]);

  const isCurrentBookmarked = useMemo(() => {
    if (!activeTab || activeTab.url === 'about:newtab') return false;
    return bookmarks.some((b) => b.url === activeTab.url);
  }, [activeTab, bookmarks]);

  const toggleCurrentBookmark = useCallback(() => {
    if (!activeTab || activeTab.url === 'about:newtab') {
      showToast('افتح صفحة أولاً لإضافتها للإشارات المرجعية');
      return;
    }
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.url === activeTab.url);
      if (exists) {
        showToast('تمت إزالة الصفحة من الإشارات المرجعية');
        return prev.filter((b) => b.url !== activeTab.url);
      }
      showToast('تم الحفظ في الإشارات المرجعية');
      return [
        {
          id: `bm_${Date.now()}`,
          title: activeTab.title || extractHost(activeTab.url),
          url: activeTab.url,
          createdAt: Date.now(),
        },
        ...prev,
      ];
    });
  }, [activeTab, showToast]);

  const addBookmark = useCallback(
    (title: string, url: string) => {
      const normalized = normalizeInputToUrl(url, settings.searchEngineUrl);
      setBookmarks((prev) => [
        {
          id: `bm_${Date.now()}`,
          title: title.trim() || extractHost(normalized),
          url: normalized,
          createdAt: Date.now(),
        },
        ...prev,
      ]);
      showToast('تمت إضافة الإشارة المرجعية');
    },
    [settings.searchEngineUrl, showToast]
  );

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const reorderBookmarks = useCallback((oldIndex: number, newIndex: number) => {
    setBookmarks((prev) => {
      if (oldIndex < 0 || newIndex < 0 || oldIndex >= prev.length || newIndex >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(oldIndex, 1);
      next.splice(newIndex, 0, moved);
      return next;
    });
  }, []);

  // Downloads actions
  const startTurboDownload = useCallback(
    async (url: string, fileName?: string, threadCount?: number, speedLimitKbps?: number) => {
      const cleanUrl = url.trim();
      if (!/^https?:\/\//i.test(cleanUrl)) {
        showToast('يرجى إدخال رابط يبدأ بـ http:// أو https://');
        return;
      }
      const { download } = await TurboDownloader.startDownload({
        url: cleanUrl,
        fileName: fileName?.trim() || undefined,
        threadCount: threadCount ?? settings.defaultThreads,
        speedLimitKbps: speedLimitKbps ?? settings.speedLimitKbps,
      });
      setDownloads((prev) => [download, ...prev.filter((d) => d.id !== download.id)]);
      showToast(`بدأ التنزيل (${download.threadCount} مسارات): ${download.fileName}`);
    },
    [settings.defaultThreads, settings.speedLimitKbps, showToast]
  );

  const pauseDownload = useCallback(async (id: string) => {
    await TurboDownloader.pauseDownload({ id });
  }, []);

  const resumeDownload = useCallback(async (id: string) => {
    await TurboDownloader.resumeDownload({ id });
  }, []);

  const cancelDownload = useCallback(async (id: string) => {
    await TurboDownloader.cancelDownload({ id, deleteFile: true });
    setDownloads((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const openDownloadedFile = useCallback(async (id: string) => {
    await TurboDownloader.openDownloadedFile({ id });
  }, []);

  const updateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearProfileData = useCallback(
    async (profileId: ProfileId) => {
      await NativeBrowser.clearProfileData({ profileId });
      showToast('تم مسح بيانات الملف بنجاح');
    },
    [showToast]
  );

  const dismissClipboardBanner = useCallback(() => {
    dismissedClipboardRef.current = clipboardUrl;
    setClipboardUrl(null);
  }, [clipboardUrl]);

  const openAddDownloadModal = useCallback((initialUrl = '') => {
    setPrefillDownloadUrl(initialUrl);
    setActivePanel('add-download');
  }, []);

  // Hardware Back Button support:
  // close active sheet/drawer/menu -> go back in WebView history -> return to New Tab -> exit
  useEffect(() => {
    const sub = CapApp.addListener('backButton', async () => {
      if (activePanel !== 'none') {
        setActivePanel('none');
        return;
      }
      if (activeTab && activeTab.url !== 'about:newtab') {
        const wentBack = await goBack();
        if (wentBack) return;
      }
      CapApp.exitApp().catch(() => undefined);
    });
    return () => {
      sub.then((h) => h.remove()).catch(() => undefined);
    };
  }, [activePanel, activeTab, goBack]);

  const activeDownloads = useMemo(
    () => downloads.filter((d) => d.status === 'downloading' || d.status === 'queued'),
    [downloads]
  );

  const pausedDownloads = useMemo(
    () => downloads.filter((d) => d.status === 'paused'),
    [downloads]
  );

  const sleepingTabsCount = useMemo(
    () => tabs.filter((t) => t.isSleeping).length,
    [tabs]
  );

  return {
    tabs,
    activeTab,
    activeTabId,
    activeProfile,
    setActiveProfile,
    bookmarks,
    downloads,
    activeDownloads,
    pausedDownloads,
    sleepingTabsCount,
    settings,
    updateSettings,
    activePanel,
    setActivePanel,
    blockedAdsCount,
    clipboardUrl,
    dismissClipboardBanner,
    prefillDownloadUrl,
    openAddDownloadModal,
    toastMessage,
    showToast,
    isCurrentBookmarked,
    navigateTo,
    openNewTab,
    selectTab,
    closeTab,
    reorderTabs,
    sleepInactiveTabs,
    goBack,
    goForward,
    reloadOrStop,
    toggleDesktopMode,
    toggleCurrentBookmark,
    addBookmark,
    removeBookmark,
    reorderBookmarks,
    startTurboDownload,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    openDownloadedFile,
    clearProfileData,
    checkClipboardForUrl,
  };
}
