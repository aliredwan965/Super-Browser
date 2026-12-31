import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { ProfileId } from '@/types/browser';

export interface NativeBrowserPlugin {
  openTab(options: {
    tabId: string;
    url: string;
    profileId: ProfileId;
    desktopMode?: boolean;
  }): Promise<void>;
  switchTab(options: { tabId: string }): Promise<void>;
  navigate(options: { tabId: string; url: string }): Promise<void>;
  goBack(options: { tabId: string }): Promise<{ navigated: boolean }>;
  goForward(options: { tabId: string }): Promise<{ navigated: boolean }>;
  reload(options: { tabId: string }): Promise<void>;
  stopLoading(options: { tabId: string }): Promise<void>;
  sleepTab(options: { tabId: string }): Promise<void>;
  closeTab(options: { tabId: string }): Promise<void>;
  setAdBlockEnabled(options: { enabled: boolean }): Promise<void>;
  setDesktopMode(options: { tabId: string; enabled: boolean }): Promise<void>;
  setViewportInsets(options: { topPx: number; bottomPx: number }): Promise<void>;
  setVisible(options: { visible: boolean }): Promise<void>;
  clearProfileData(options: { profileId: ProfileId }): Promise<void>;
  addListener(
    eventName: 'pageStarted',
    listenerFunc: (data: { tabId: string; url: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'pageFinished',
    listenerFunc: (data: {
      tabId: string;
      url: string;
      title: string;
      canGoBack: boolean;
      canGoForward: boolean;
    }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'progressChanged',
    listenerFunc: (data: { tabId: string; progress: number }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'titleChanged',
    listenerFunc: (data: { tabId: string; title: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'adBlocked',
    listenerFunc: (data: { tabId: string; host: string; totalBlocked: number }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'downloadIntercepted',
    listenerFunc: (data: { url: string; fileName: string; mimeType?: string }) => void
  ): Promise<PluginListenerHandle>;
}

const NativeBrowserRaw = registerPlugin<NativeBrowserPlugin>('NativeBrowser');

const noopHandle: PluginListenerHandle = {
  remove: async () => undefined,
};

const webStub: NativeBrowserPlugin = {
  openTab: async () => undefined,
  switchTab: async () => undefined,
  navigate: async () => undefined,
  goBack: async () => ({ navigated: false }),
  goForward: async () => ({ navigated: false }),
  reload: async () => undefined,
  stopLoading: async () => undefined,
  sleepTab: async () => undefined,
  closeTab: async () => undefined,
  setAdBlockEnabled: async () => undefined,
  setDesktopMode: async () => undefined,
  setViewportInsets: async () => undefined,
  setVisible: async () => undefined,
  clearProfileData: async () => undefined,
  addListener: async () => noopHandle,
};

export const NativeBrowser: NativeBrowserPlugin = Capacitor.isNativePlatform()
  ? NativeBrowserRaw
  : webStub;
