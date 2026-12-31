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
          {/* Click-outside backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/45"
          />

          {/* Chrome Overflow Menu anchored top-left in RTL */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -8 }}
            transition={MOTION_TRANSITIONS.panel}
            className="fixed top-14 left-3 z-50 w-[268px] max-w-[calc(100vw-24px)]"
          >
            <FlatFrostedGlass cornerRadius={16}>
              {/* Chrome Quick Action Strip */}
              <div className="grid grid-cols-4 border-b border-[#2A2F3A] bg-[#121417]/70">
                <button
                  type="button"
                  disabled={!canGoBack}
                  onClick={() => {
                    onClose();
                    onGoBack();
                  }}
                  className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-[#252A34]"
                  title="رجوع"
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
                  className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-[#252A34]"
                  title="تقدم"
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
                  className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-[#252A34]"
                  title="إشارة مرجعية"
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
                  className="h-11 flex items-center justify-center text-[#F3F4F6] disabled:opacity-35 hover:bg-[#252A34]"
                  title="إعادة تحميل"
                >
                  <RotateCw className="h-[17px] w-[17px]" />
                </button>
              </div>

              {/* Menu Items */}
              <div className="py-1.5 divide-y divide-[#2A2F3A]/60">
                <div className="py-1">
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

                <div className="py-1">
                  <MenuRow
                    icon={<Download className="h-4 w-4 text-[#F59E0B]" />}
                    label="مدير التنزيلات السريع (Turbo)"
                    badge={activeDownloadsCount > 0 ? String(activeDownloadsCount) : undefined}
                    onClick={() => {
                      onClose();
                      onOpenDownloads();
                    }}
                  />
                  <MenuRow
                    icon={<Link2 className="h-4 w-4 text-[#9CA3AF]" />}
                    label="إضافة تنزيل من رابط مباشر"
                    onClick={() => {
                      onClose();
                      onAddDownloadUrl();
                    }}
                  />
                  <MenuRow
                    icon={<Bookmark className="h-4 w-4 text-[#9CA3AF]" />}
                    label="الإشارات المرجعية"
                    onClick={() => {
                      onClose();
                      onOpenBookmarks();
                    }}
                  />
                </div>

                <div className="py-1">
                  <MenuRow
                    icon={<AnimatedShieldIcon active={adBlockEnabled} size={16} />}
                    label="مانع الإعلانات والتتبع"
                    trailing={
                      <span
                        className={cn(
                          'text-[11px] font-medium px-2 py-0.5 rounded-md border',
                          adBlockEnabled
                            ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]/40'
                            : 'bg-[#121417] text-[#6B7280] border-[#2A2F3A]'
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
                    icon={<Moon className="h-4 w-4 text-[#9CA3AF]" />}
                    label="تنويم التبويبات غير النشطة"
                    onClick={() => {
                      onClose();
                      onSleepInactiveTabs();
                    }}
                  />
                  <MenuRow
                    icon={<Monitor className="h-4 w-4 text-[#9CA3AF]" />}
                    label="الموقع الإلكتروني لسطح المكتب"
                    trailing={
                      <span
                        className={cn(
                          'h-4 w-4 rounded border flex items-center justify-center text-[10px]',
                          desktopMode
                            ? 'bg-[#F59E0B] border-[#F59E0B] text-[#121417] font-bold'
                            : 'border-[#384050] bg-[#121417]'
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

                <div className="py-1">
                  <MenuRow
                    icon={<Users className="h-4 w-4 text-[#38BDF8]" />}
                    label="تبديل الملفات والحاويات"
                    onClick={() => {
                      onClose();
                      onOpenProfiles();
                    }}
                  />
                  <MenuRow
                    icon={<Settings className="h-4 w-4 text-[#9CA3AF]" />}
                    label="الإعدادات"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                  />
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
  badge?: string;
  trailing?: React.ReactNode;
  onClick: () => void;
}

const MenuRow: React.FC<MenuRowProps> = ({ icon, label, badge, trailing, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-right text-[13px] text-[#F3F4F6] hover:bg-[#252A34] active:bg-[#2A2F3A] transition-colors"
  >
    <span className="flex items-center gap-3 min-w-0">
      <span className="shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
    </span>
    {badge && (
      <span className="shrink-0 h-5 min-w-[20px] px-1.5 rounded-full bg-[#F59E0B] text-[#121417] text-[11px] font-bold font-mono flex items-center justify-center">
        {badge}
      </span>
    )}
    {trailing && <span className="shrink-0">{trailing}</span>}
  </button>
);
