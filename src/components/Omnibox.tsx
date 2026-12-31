import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Home,
  Lock,
  MoreVertical,
  RotateCw,
  Search,
  X,
  Globe,
  Download,
} from 'lucide-react';
import type { BrowserTab, ProfileId } from '@/types/browser';
import { BROWSER_PROFILES } from '@/store/useBrowserStore';
import { AffectButton } from '@/components/ui/affect-button';
import { AnimatedBookmarkIcon, AnimatedShieldIcon } from '@/components/ui/animate-icons';
import { cn, extractHost } from '@/lib/utils';
import { BEZIER_CURVES, MOTION_TRANSITIONS } from '@/lib/easing';

interface OmniboxProps {
  activeTab: BrowserTab;
  tabCount: number;
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  isBookmarked: boolean;
  activeDownloadsCount: number;
  onNavigate: (input: string) => void;
  onGoHome: () => void;
  onReloadOrStop: () => void;
  onToggleAdBlock: () => void;
  onToggleBookmark: () => void;
  onOpenTabSwitcher: () => void;
  onOpenMenu: () => void;
  onOpenProfiles: () => void;
  onOpenDownloads: () => void;
  onHeightChange?: (heightPx: number) => void;
}

export const Omnibox: React.FC<OmniboxProps> = ({
  activeTab,
  tabCount,
  adBlockEnabled,
  blockedAdsCount,
  isBookmarked,
  activeDownloadsCount,
  onNavigate,
  onGoHome,
  onReloadOrStop,
  onToggleAdBlock,
  onToggleBookmark,
  onOpenTabSwitcher,
  onOpenMenu,
  onOpenProfiles,
  onOpenDownloads,
  onHeightChange,
}) => {
  const isNewTab = activeTab.url === 'about:newtab';
  const [focused, setFocused] = useState(false);
  const [inputValue, setInputValue] = useState(isNewTab ? '' : activeTab.url);
  const inputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  const profile =
    BROWSER_PROFILES.find((p) => p.id === (activeTab.profileId as ProfileId)) ??
    BROWSER_PROFILES[0];

  useEffect(() => {
    if (!focused) {
      setInputValue(isNewTab ? '' : activeTab.url);
    }
  }, [activeTab.url, isNewTab, focused]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el || !onHeightChange) return;
    const report = () => {
      const rect = el.getBoundingClientRect();
      onHeightChange(Math.round(rect.bottom));
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onHeightChange]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    inputRef.current?.blur();
    setFocused(false);
    onNavigate(trimmed);
  };

  const isHttps = activeTab.url.startsWith('https://');
  const displayHost = isNewTab ? '' : extractHost(activeTab.url);

  return (
    <header
      ref={headerRef}
      className="relative z-30 w-full bg-[#1E2229] border-b border-[#2A2F3A] pt-safe select-none"
    >
      <div className="flex items-center gap-1.5 px-2 py-2">
        {/* Start side (Right in RTL): Home + Profile dot */}
        {!focused && (
          <div className="flex items-center gap-0.5 shrink-0">
            <AffectButton
              size="icon"
              variant="toolbar"
              onClick={onGoHome}
              title="الصفحة الرئيسية"
              aria-label="الصفحة الرئيسية"
            >
              <Home className="h-[18px] w-[18px] text-[#F3F4F6]" />
            </AffectButton>

            <button
              type="button"
              onClick={onOpenProfiles}
              title={profile.name}
              aria-label={profile.name}
              className="h-7 px-1.5 rounded-lg bg-[#121417] border border-[#2A2F3A] hover:border-[#F59E0B] flex items-center gap-1 transition-colors"
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: profile.badgeColor }}
              />
              <span className="text-[10px] font-medium text-[#9CA3AF] hidden sm:inline">
                {profile.name}
              </span>
            </button>
          </div>
        )}

        {/* Center: Chrome Omnibox Address Pill */}
        <motion.form
          onSubmit={handleSubmit}
          layout
          transition={MOTION_TRANSITIONS.omnibox}
          className={cn(
            'flex-1 min-w-0 flex items-center h-10 rounded-full bg-[#121417] border px-2 gap-1.5 transition-colors duration-150',
            focused ? 'border-[#F59E0B]' : 'border-[#2A2F3A]'
          )}
        >
          {/* SSL / Ad-Block Shield toggle inside Omnibox */}
          <button
            type="button"
            onClick={onToggleAdBlock}
            title={
              adBlockEnabled
                ? `مانع الإعلانات مفعّل (تم حظر ${blockedAdsCount})`
                : 'مانع الإعلانات متوقف'
            }
            aria-label="تبديل مانع الإعلانات"
            className={cn(
              'shrink-0 h-7 px-1.5 rounded-full flex items-center gap-1 transition-colors',
              adBlockEnabled
                ? 'text-[#F59E0B] bg-[#2B2417]'
                : 'text-[#6B7280] hover:text-[#9CA3AF]'
            )}
          >
            <AnimatedShieldIcon active={adBlockEnabled} size={15} />
            {!focused && isHttps && (
              <Lock className="h-3 w-3 text-[#22C55E]" />
            )}
            {!focused && !isHttps && !isNewTab && (
              <Globe className="h-3 w-3 text-[#9CA3AF]" />
            )}
          </button>

          {/* Strict LTR URL input */}
          <div className="flex-1 min-w-0 relative flex items-center">
            {!focused && !isNewTab ? (
              <button
                type="button"
                onClick={() => {
                  setFocused(true);
                  setInputValue(activeTab.url);
                  window.setTimeout(() => {
                    inputRef.current?.focus();
                    inputRef.current?.select();
                  }, 20);
                }}
                className="w-full text-left truncate ltr-text text-[13px] font-medium text-[#F3F4F6] py-1"
              >
                {displayHost}
              </button>
            ) : (
              <input
                ref={inputRef}
                type="text"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                dir={inputValue ? 'ltr' : 'rtl'}
                value={inputValue}
                onFocus={() => {
                  setFocused(true);
                  if (!isNewTab && !inputValue) setInputValue(activeTab.url);
                }}
                onBlur={() => {
                  window.setTimeout(() => setFocused(false), 120);
                }}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="ابحث في google.ps أو أدخل عنواناً..."
                className={cn(
                  'w-full bg-transparent text-[13px] text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none',
                  inputValue ? 'ltr-text font-mono text-[12.5px]' : 'text-right'
                )}
              />
            )}
          </div>

          {/* Right action inside omnibox: Clear / Reload / Go */}
          {focused ? (
            <div className="flex items-center gap-1 shrink-0">
              {inputValue && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setInputValue('')}
                  className="h-6 w-6 rounded-full flex items-center justify-center text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1E2229]"
                  aria-label="مسح"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="h-7 w-7 rounded-full bg-[#F59E0B] text-[#121417] flex items-center justify-center"
                aria-label="انتقال"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            !isNewTab && (
              <button
                type="button"
                onClick={onReloadOrStop}
                className="shrink-0 h-7 w-7 rounded-full flex items-center justify-center text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1E2229]"
                aria-label={activeTab.isLoading ? 'إيقاف التحميل' : 'إعادة التحميل'}
              >
                {activeTab.isLoading ? (
                  <X className="h-3.5 w-3.5 text-[#F59E0B]" />
                ) : (
                  <RotateCw className="h-3.5 w-3.5" />
                )}
              </button>
            )
          )}
        </motion.form>

        {/* End side (Left in RTL): Bookmark, Downloads quick badge, Chrome Tab Counter, 3-dot Menu */}
        {!focused && (
          <div className="flex items-center gap-0.5 shrink-0">
            {!isNewTab && (
              <AffectButton
                size="icon"
                variant="toolbar"
                onClick={onToggleBookmark}
                aria-label="حفظ إشارة مرجعية"
                title="إشارة مرجعية"
                className="hidden xs:inline-flex"
              >
                <AnimatedBookmarkIcon saved={isBookmarked} size={17} />
              </AffectButton>
            )}

            {activeDownloadsCount > 0 && (
              <AffectButton
                size="icon"
                variant="toolbar"
                active
                onClick={onOpenDownloads}
                aria-label="التنزيلات النشطة"
                title="التنزيلات النشطة"
              >
                <Download className="h-[17px] w-[17px] text-[#F59E0B]" />
              </AffectButton>
            )}

            {/* Chrome-style Tab Counter Badge */}
            <AffectButton
              size="icon"
              variant="toolbar"
              onClick={onOpenTabSwitcher}
              aria-label={`التبويبات المفتوحة (${tabCount})`}
              title="التبويبات"
            >
              <span className="h-[22px] min-w-[22px] px-1 rounded-[6px] border-[1.75px] border-[#F3F4F6] flex items-center justify-center text-[11px] font-bold font-mono leading-none text-[#F3F4F6]">
                {tabCount > 99 ? ':D' : tabCount}
              </span>
            </AffectButton>

            {/* 3-Dot Overflow Menu */}
            <AffectButton
              size="icon"
              variant="toolbar"
              onClick={onOpenMenu}
              aria-label="القائمة"
              title="القائمة"
            >
              <MoreVertical className="h-[19px] w-[19px] text-[#F3F4F6]" />
            </AffectButton>
          </div>
        )}
      </div>

      {/* Flat Amber Page Loading Progress Bar */}
      <div className="h-[2px] w-full bg-transparent overflow-hidden" dir="ltr">
        {activeTab.isLoading && (
          <motion.div
            className="h-full bg-[#F59E0B]"
            initial={{ width: '8%' }}
            animate={{ width: `${Math.max(12, Math.min(100, activeTab.progress))}%` }}
            transition={{ duration: 0.2, ease: BEZIER_CURVES.chromePanel }}
          />
        )}
      </div>
    </header>
  );
};
