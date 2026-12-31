import React, { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBrowserStore } from '@/store/useBrowserStore';
import { NativeBrowser } from '@/plugins/nativeBrowser';
import { Omnibox } from '@/components/Omnibox';
import { NewTabPage } from '@/components/NewTabPage';
import { WebViewport } from '@/components/WebViewport';
import { ContextMenu } from '@/components/ContextMenu';
import { TabSwitcher } from '@/components/TabSwitcher';
import { BookmarksView } from '@/components/BookmarksView';
import { FloatingDownloadPill } from '@/components/FloatingDownloadPill';
import {
  AddDownloadModal,
  DownloadManagerSheet,
} from '@/components/DownloadManagerSheet';
import { ProfilesSheet } from '@/components/ProfilesSheet';
import { SettingsView } from '@/components/SettingsView';
import { MOTION_TRANSITIONS } from '@/lib/easing';

export const App: React.FC = () => {
  const store = useBrowserStore();
  const [headerHeight, setHeaderHeight] = useState<number>(58);

  const handleOmniboxHeightChange = useCallback((heightPx: number) => {
    setHeaderHeight(heightPx);
    NativeBrowser.setViewportInsets({ topPx: heightPx, bottomPx: 0 }).catch(() => undefined);
  }, []);

  const isNewTab = !store.activeTab || store.activeTab.url === 'about:newtab';

  return (
    <div
      dir="rtl"
      className="h-full w-full flex flex-col bg-[#121417] text-[#F3F4F6] overflow-hidden select-none"
    >
      {/* Top Chrome-style Omnibox Toolbar */}
      <Omnibox
        activeTab={store.activeTab}
        tabCount={store.tabs.length}
        adBlockEnabled={store.settings.adBlockEnabled}
        blockedAdsCount={store.blockedAdsCount}
        isBookmarked={store.isCurrentBookmarked}
        activeDownloadsCount={store.activeDownloads.length}
        onNavigate={(input) => store.navigateTo(input)}
        onGoHome={() => store.navigateTo('about:newtab')}
        onReloadOrStop={store.reloadOrStop}
        onToggleAdBlock={() =>
          store.updateSettings({ adBlockEnabled: !store.settings.adBlockEnabled })
        }
        onToggleBookmark={store.toggleCurrentBookmark}
        onOpenTabSwitcher={() => store.setActivePanel('tabs')}
        onOpenMenu={() =>
          store.setActivePanel(store.activePanel === 'menu' ? 'none' : 'menu')
        }
        onOpenProfiles={() => store.setActivePanel('profiles')}
        onOpenDownloads={() => store.setActivePanel('downloads')}
        onHeightChange={handleOmniboxHeightChange}
      />

      {/* Main Content Area: New Tab Page or Web Viewport */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {isNewTab ? (
            <motion.div
              key={`newtab-${store.activeTab.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={MOTION_TRANSITIONS.panel}
              className="h-full w-full"
            >
              <NewTabPage
                bookmarks={store.bookmarks}
                adBlockEnabled={store.settings.adBlockEnabled}
                blockedAdsCount={store.blockedAdsCount}
                sleepingTabsCount={store.sleepingTabsCount}
                activeDownloadsCount={store.activeDownloads.length}
                defaultThreads={store.settings.defaultThreads}
                clipboardUrl={store.clipboardUrl}
                onSearchOrNavigate={(q) => store.navigateTo(q)}
                onOpenDownloads={() => store.setActivePanel('downloads')}
                onAddDownloadUrl={(prefill) => store.openAddDownloadModal(prefill ?? '')}
                onDismissClipboard={store.dismissClipboardBanner}
                onOpenBookmarks={() => store.setActivePanel('bookmarks')}
                onOpenTabs={() => store.setActivePanel('tabs')}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`web-${store.activeTab.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={MOTION_TRANSITIONS.panel}
              className="h-full w-full"
            >
              <WebViewport
                tab={store.activeTab}
                adBlockEnabled={store.settings.adBlockEnabled}
                onGoBack={() => {
                  store.goBack().catch(() => undefined);
                }}
                onDownloadUrl={(u) => store.openAddDownloadModal(u)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Frosted Glass Download Pill (only when downloads active/paused and no full sheet open) */}
      <FloatingDownloadPill
        downloads={store.downloads}
        hidden={store.activePanel !== 'none'}
        onExpand={() => store.setActivePanel('downloads')}
        onTogglePause={(item) => {
          if (item.status === 'downloading') {
            store.pauseDownload(item.id);
          } else {
            store.resumeDownload(item.id);
          }
        }}
      />

      {/* Chrome 3-Dot Overflow Menu (Frosted Glass) */}
      <ContextMenu
        open={store.activePanel === 'menu'}
        headerHeight={headerHeight}
        onClose={() => store.setActivePanel('none')}
        canGoBack={!isNewTab}
        canGoForward={store.activeTab.canGoForward}
        isBookmarked={store.isCurrentBookmarked}
        isWebPage={!isNewTab}
        desktopMode={store.activeTab.desktopMode}
        adBlockEnabled={store.settings.adBlockEnabled}
        blockedAdsCount={store.blockedAdsCount}
        activeDownloadsCount={store.activeDownloads.length}
        onGoBack={() => {
          store.goBack().catch(() => undefined);
        }}
        onGoForward={() => {
          store.goForward().catch(() => undefined);
        }}
        onReload={store.reloadOrStop}
        onToggleBookmark={store.toggleCurrentBookmark}
        onNewTab={() => store.openNewTab('about:newtab')}
        onNewIsolatedTab={() => store.openNewTab('about:newtab', 'isolated')}
        onOpenBookmarks={() => store.setActivePanel('bookmarks')}
        onOpenDownloads={() => store.setActivePanel('downloads')}
        onAddDownloadUrl={() => store.openAddDownloadModal(store.clipboardUrl ?? '')}
        onSleepInactiveTabs={store.sleepInactiveTabs}
        onToggleDesktopMode={store.toggleDesktopMode}
        onToggleAdBlock={() =>
          store.updateSettings({ adBlockEnabled: !store.settings.adBlockEnabled })
        }
        onOpenProfiles={() => store.setActivePanel('profiles')}
        onOpenSettings={() => store.setActivePanel('settings')}
      />

      {/* Swipeable / Sortable Tab Switcher Grid */}
      <TabSwitcher
        open={store.activePanel === 'tabs'}
        tabs={store.tabs}
        activeTabId={store.activeTabId}
        activeProfile={store.activeProfile}
        onClose={() => store.setActivePanel('none')}
        onSelectTab={store.selectTab}
        onCloseTab={store.closeTab}
        onNewTab={(profileId) => store.openNewTab('about:newtab', profileId)}
        onReorderTabs={store.reorderTabs}
        onSleepInactiveTabs={store.sleepInactiveTabs}
      />

      {/* Bookmarks View with Drag-and-Drop Sorting */}
      <BookmarksView
        open={store.activePanel === 'bookmarks'}
        bookmarks={store.bookmarks}
        onClose={() => store.setActivePanel('none')}
        onOpenUrl={(url, inNewTab) => {
          if (inNewTab) {
            store.openNewTab(url);
          } else {
            store.navigateTo(url);
          }
        }}
        onAddBookmark={store.addBookmark}
        onRemoveBookmark={store.removeBookmark}
        onReorderBookmarks={store.reorderBookmarks}
      />

      {/* Full 1DM-style Turbo Download Manager Sheet */}
      <DownloadManagerSheet
        open={store.activePanel === 'downloads'}
        downloads={store.downloads}
        defaultThreads={store.settings.defaultThreads}
        defaultSpeedLimitKbps={store.settings.speedLimitKbps}
        onClose={() => store.setActivePanel('none')}
        onOpenAddModal={() => store.openAddDownloadModal(store.clipboardUrl ?? '')}
        onPause={store.pauseDownload}
        onResume={store.resumeDownload}
        onCancel={store.cancelDownload}
        onOpenFile={store.openDownloadedFile}
      />

      {/* Add Download From URL Modal */}
      <AddDownloadModal
        open={store.activePanel === 'add-download'}
        initialUrl={store.prefillDownloadUrl}
        defaultThreads={store.settings.defaultThreads}
        defaultSpeedLimitKbps={store.settings.speedLimitKbps}
        onClose={() => store.setActivePanel('downloads')}
        onStartDownload={(url, fileName, threads, limit) => {
          store.startTurboDownload(url, fileName, threads, limit).catch(() => undefined);
        }}
      />

      {/* Multi-Profile & Isolated Containers Sheet */}
      <ProfilesSheet
        open={store.activePanel === 'profiles'}
        activeProfile={store.activeProfile}
        onClose={() => store.setActivePanel('none')}
        onSelectProfile={(id) => {
          store.setActiveProfile(id);
          store.showToast('تم تبديل الملف النشط');
        }}
        onOpenTabInProfile={(id) => store.openNewTab('about:newtab', id)}
        onClearProfileData={(id) => {
          store.clearProfileData(id).catch(() => undefined);
        }}
      />

      {/* Settings Screen */}
      <SettingsView
        open={store.activePanel === 'settings'}
        settings={store.settings}
        blockedAdsCount={store.blockedAdsCount}
        onClose={() => store.setActivePanel('none')}
        onUpdateSettings={store.updateSettings}
      />

      {/* Flat Toast Notification */}
      <AnimatePresence>
        {store.toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={MOTION_TRANSITIONS.panel}
            className="fixed bottom-20 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none"
          >
            <div className="px-4 py-2 rounded-xl bg-[#1E2229] border border-[#F59E0B]/60 text-xs font-medium text-[#F3F4F6]">
              {store.toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
