import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Download,
  Monitor,
  Moon,
  Plus,
  RotateCw,
  Settings,
  Shield,
  Users,
  Link2,
} from 'lucide-react';
import { FlatFrostedGlass } from '@/components/ui/flat-frosted-glass';
import { AnimatedBookmarkIcon, AnimatedShieldIcon } from '@/components/ui/animate-icons';
import { MOTION_TRANSITIONS } from '@/lib/easing';
import { cn } from '@/lib/utils';

interface ContextMenuProps {
  open: boolean;
  headerHeight?: number;
  onClose: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  isBookmarked: boolean;
  isWebPage: boolean;
  desktopMode: boolean;
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  activeDownloadsCount: number;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onToggleBookmark: () => void;
  onNewTab: () => void;
  onNewIsolatedTab: () => void;
  onOpenBookmarks: () => void;
  onOpenDownloads: () => void;
  onAddDownloadUrl: () => void;
  onSleepInactiveTabs: () => void;
  onToggleDesktopMode: () => void;
  onToggleAdBlock: () => void;
  onOpenProfiles: () => void;
  onOpenSettings: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  open,
  headerHeight = 58,
  onClose,
  canGoBack,
  canGoForward,
  isBookmarked,
  isWebPage,
  desktopMode,
  adBlockEnabled,
  blockedAdsCount,
  activeDownloadsCount,
  onGoBack,
  onGoForward,
  onReload,
  onToggleBookmark,
  onNewTab,
  onNewIsolatedTab,
  onOpenBookmarks,
  onOpenDownloads,
  onAddDownloadUrl,
  onSleepInactiveTabs,
  onToggleDesktopMode,
  onToggleAdBlock,
  onOpenProfiles,
  onOpenSettings,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Separate click-outside backdrop (lower z-index, subtle dim, NO blur for smooth WebView perf) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.16)' }}
            aria-hidden="true"
          />

          {/* Chrome Overflow Menu anchored directly below the top-left 3-dot button in RTL */}
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.94, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -6 }}
            transition={MOTION_TRANSITIONS.panel}
            className="fixed z-50 flex flex-col items-stretch justify-start"
            style={{
              top: `calc(${headerHeight}px + 6px)`,
              left: '12px',
              right: 'auto',
              width: 'min(260px, calc(100vw - 24px))',
              height: 'fit-content',
              maxHeight: '75vh',
              transformOrigin: 'top left',
            }}
          >
            <FlatFrostedGlass
              cornerRadius={16}
              className="w-full"
              style={{ maxHeight: '75vh' }}
            >
              {/* Scrollable inner wrapper starting strictly from the top */}
              <div className="flex flex-col items-stretch justify-start w-full max-h-[75vh] overflow-y-auto overscroll-contain">
                {/* Chrome Quick Action Strip */}
                <div className="shrink-0 grid grid-cols-4 border-b border-white/[0.1] bg-[#121417]/55">
                  <button
                    type="button"
                    disabled={!canGoBack}
                    onClick={() => {
                      onClose();
                      onGoBack();
                    }}
                    className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-white/[0.06] active:bg-[#F59E0B]/20 active:text-[#F59E0B] transition-colors"
                    title="رجوع"
                    aria-label="رجوع"
                  >
                    <ArrowRight className="h-[18px] w-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={!canGoForward}
                    onClick={() => {
                      onClose();
                      onGoForward();
                    }}
                    className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-white/[0.06] active:bg-[#F59E0B]/20 active:text-[#F59E0B] transition-colors"
                    title="تقدم"
                    aria-label="تقدم"
                  >
                    <ArrowLeft className="h-[18px] w-[18px]" />
                  </button>
                  <button
                    type="button"
                    disabled={!isWebPage}
                    onClick={() => {
                      onToggleBookmark();
                      onClose();
                    }}
                    className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-white/[0.06] active:bg-[#F59E0B]/20 transition-colors"
                    title="إشارة مرجعية"
                    aria-label="إشارة مرجعية"
                  >
                    <AnimatedBookmarkIcon saved={isBookmarked} size={18} />
                  </button>
                  <button
                    type="button"
                    disabled={!isWebPage}
                    onClick={() => {
                      onClose();
                      onReload();
                    }}
                    className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-white/[0.06] active:bg-[#F59E0B]/20 active:text-[#F59E0B] transition-colors"
                    title="إعادة تحميل"
                    aria-label="إعادة تحميل"
                  >
                    <RotateCw className="h-[17px] w-[17px]" />
                  </button>
                </div>

                {/* Menu Items */}
                <div className="py-1 divide-y divide-white/[0.08]">
                  <div className="py-0.5">
                    <MenuRow
                      icon={<Plus className="h-4 w-4 text-[#F59E0B]" />}
                      label="علامة تبويب جديدة"
                      onClick={() => {
                        onClose();
                        onNewTab();
                      }}
                    />
                    <MenuRow
                      icon={<Shield className="h-4 w-4 text-[#22C55E]" />}
                      label="تبويب في حاوية معزولة"
                      onClick={() => {
                        onClose();
                        onNewIsolatedTab();
                      }}
                    />
                  </div>

                  <div className="py-0.5">
                    <MenuRow
                      icon={<Download className="h-4 w-4 text-[#F59E0B]" />}
                      label="مدير التنزيلات السريع (Turbo)"
                      active={activeDownloadsCount > 0}
                      badge={activeDownloadsCount > 0 ? String(activeDownloadsCount) : undefined}
                      onClick={() => {
                        onClose();
                        onOpenDownloads();
                      }}
                    />
                    <MenuRow
                      icon={<Link2 className="h-4 w-4 text-[#F3F4F6]" />}
                      label="إضافة تنزيل من رابط مباشر"
                      onClick={() => {
                        onClose();
                        onAddDownloadUrl();
                      }}
                    />
                    <MenuRow
                      icon={<Bookmark className="h-4 w-4 text-[#F3F4F6]" />}
                      label="الإشارات المرجعية"
                      onClick={() => {
                        onClose();
                        onOpenBookmarks();
                      }}
                    />
                  </div>

                  <div className="py-0.5">
                    <MenuRow
                      icon={
                        <AnimatedShieldIcon
                          active={adBlockEnabled}
                          size={16}
                          className={adBlockEnabled ? 'text-[#F59E0B]' : 'text-[#9CA3AF]'}
                        />
                      }
                      label="مانع الإعلانات والتتبع"
                      active={adBlockEnabled}
                      trailing={
                        <span
                          className={cn(
                            'text-[11px] font-medium px-2 py-0.5 rounded-md border',
                            adBlockEnabled
                              ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40'
                              : 'bg-[#121417]/70 text-[#9CA3AF] border-white/[0.1]'
                          )}
                        >
                          {adBlockEnabled ? `${blockedAdsCount} محظور` : 'متوقف'}
                        </span>
                      }
                      onClick={() => {
                        onToggleAdBlock();
                      }}
                    />
                    <MenuRow
                      icon={<Moon className="h-4 w-4 text-[#F3F4F6]" />}
                      label="تنويم التبويبات غير النشطة"
                      onClick={() => {
                        onClose();
                        onSleepInactiveTabs();
                      }}
                    />
                    <MenuRow
                      icon={
                        <Monitor
                          className={cn(
                            'h-4 w-4',
                            desktopMode ? 'text-[#F59E0B]' : 'text-[#F3F4F6]'
                          )}
                        />
                      }
                      label="الموقع الإلكتروني لسطح المكتب"
                      active={desktopMode}
                      trailing={
                        <span
                          className={cn(
                            'h-4 w-4 rounded border flex items-center justify-center text-[10px]',
                            desktopMode
                              ? 'bg-[#F59E0B] border-[#F59E0B] text-[#121417] font-bold'
                              : 'border-white/25 bg-[#121417]/60'
                          )}
                        >
                          {desktopMode ? '✓' : ''}
                        </span>
                      }
                      onClick={() => {
                        onToggleDesktopMode();
                        onClose();
                      }}
                    />
                  </div>

                  <div className="py-0.5">
                    <MenuRow
                      icon={<Users className="h-4 w-4 text-[#38BDF8]" />}
                      label="تبديل الملفات والحاويات"
                      onClick={() => {
                        onClose();
                        onOpenProfiles();
                      }}
                    />
                    <MenuRow
                      icon={<Settings className="h-4 w-4 text-[#F3F4F6]" />}
                      label="الإعدادات"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                    />
                  </div>
                </div>
              </div>
            </FlatFrostedGlass>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

interface MenuRowProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  badge?: string;
  trailing?: React.ReactNode;
  onClick: () => void;
}

const MenuRow: React.FC<MenuRowProps> = ({
  icon,
  label,
  active = false,
  badge,
  trailing,
  onClick,
}) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={cn(
      'w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-right text-[13px] transition-colors',
      active
        ? 'text-[#F3F4F6] bg-[#F59E0B]/[0.08] hover:bg-[#F59E0B]/15 active:bg-[#F59E0B]/20'
        : 'text-[#F3F4F6] hover:bg-white/[0.06] active:bg-[#F59E0B]/15 active:text-[#F59E0B]'
    )}
  >
    <span className="flex items-center gap-3 min-w-0">
      <span className="shrink-0">{icon}</span>
      <span className="truncate font-medium">{label}</span>
    </span>
    {badge && (
      <span className="shrink-0 h-5 min-w-[20px] px-1.5 rounded-full bg-[#F59E0B] text-[#121417] text-[11px] font-bold font-mono flex items-center justify-center">
        {badge}
      </span>
    )}
    {trailing && <span className="shrink-0">{trailing}</span>}
  </button>
);
