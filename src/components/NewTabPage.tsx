import React, { useState } from 'react';
import {
  Search,
  Download,
  ShieldCheck,
  Moon,
  Link2,
  X,
  Compass,
  Bookmark,
  Layers,
} from 'lucide-react';
import type { BookmarkItem } from '@/types/browser';
import { FlatSplitText, FlatClickSpark, FlatMagnet } from '@/components/ui/react-bits';
import { FlatStatusCard, FlatTickerBadge } from '@/components/ui/magic-ui';
import { AffectButton } from '@/components/ui/affect-button';
import { extractHost } from '@/lib/utils';

interface NewTabPageProps {
  bookmarks: BookmarkItem[];
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  sleepingTabsCount: number;
  activeDownloadsCount: number;
  defaultThreads: number;
  clipboardUrl: string | null;
  onSearchOrNavigate: (query: string) => void;
  onOpenDownloads: () => void;
  onAddDownloadUrl: (prefill?: string) => void;
  onDismissClipboard: () => void;
  onOpenBookmarks: () => void;
  onOpenTabs: () => void;
}

export const NewTabPage: React.FC<NewTabPageProps> = ({
  bookmarks,
  adBlockEnabled,
  blockedAdsCount,
  sleepingTabsCount,
  activeDownloadsCount,
  defaultThreads,
  clipboardUrl,
  onSearchOrNavigate,
  onOpenDownloads,
  onAddDownloadUrl,
  onDismissClipboard,
  onOpenBookmarks,
  onOpenTabs,
}) => {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      onSearchOrNavigate('https://www.google.ps');
      return;
    }
    onSearchOrNavigate(query);
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#121417] px-4 pt-8 pb-28">
      <div className="max-w-lg mx-auto flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-3 pt-2">
          <div className="h-14 w-14 rounded-2xl bg-[#1E2229] border border-[#2A2F3A] flex items-center justify-center">
            <Compass className="h-7 w-7 text-[#F59E0B]" strokeWidth={2.2} />
          </div>
          <div className="flex flex-col items-center gap-1">
            <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6] ltr-inline">
              <FlatSplitText text="Super Broswer" accentIndex={1} />
            </h1>
            <p className="text-xs text-[#9CA3AF]">
              تصفح فائق السرعة مع محرك تنزيل متعدد المسارات
            </p>
          </div>
        </div>

        {/* Clean Google.ps Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center h-12 rounded-2xl bg-[#1E2229] border border-[#2A2F3A] focus-within:border-[#F59E0B] px-3.5 gap-2.5 transition-colors"
        >
          <Search className="h-4 w-4 text-[#F59E0B] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عبر Google.ps أو اكتب رابط الموقع..."
            className="flex-1 min-w-0 bg-transparent text-sm text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none"
          />
          <span className="ltr-inline text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#121417] border border-[#2A2F3A] text-[#9CA3AF] shrink-0">
            google.ps
          </span>
        </form>

        {/* Clipboard Link Auto-Detection Banner */}
        {clipboardUrl && (
          <FlatStatusCard highlighted className="p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-8 w-8 rounded-lg bg-[#2B2417] border border-[#F59E0B]/40 flex items-center justify-center shrink-0">
                  <Link2 className="h-4 w-4 text-[#F59E0B]" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F3F4F6]">
                    تم اكتشاف رابط في الحافظة
                  </p>
                  <p className="ltr-text text-[11px] font-mono text-[#9CA3AF] truncate">
                    {clipboardUrl}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissClipboard}
                className="p-1 text-[#6B7280] hover:text-[#F3F4F6]"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <AffectButton
                size="sm"
                variant="accent"
                className="flex-1"
                onClick={() => {
                  onAddDownloadUrl(clipboardUrl);
                  onDismissClipboard();
                }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>تنزيل سريع ({defaultThreads} مسارات)</span>
              </AffectButton>
              <AffectButton
                size="sm"
                variant="surface"
                onClick={() => {
                  onSearchOrNavigate(clipboardUrl);
                  onDismissClipboard();
                }}
              >
                فتح الرابط
              </AffectButton>
            </div>
          </FlatStatusCard>
        )}

        {/* Quick Dial Grid with React Bits micro-interactions */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-semibold text-[#9CA3AF]">الوصول السريع</h2>
            <button
              type="button"
              onClick={onOpenBookmarks}
              className="text-xs text-[#F59E0B] hover:underline flex items-center gap-1"
            >
              <Bookmark className="h-3 w-3" />
              <span>كل الإشارات</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2.5">
            {bookmarks.slice(0, 8).map((bm) => {
              const host = extractHost(bm.url);
              const initial = host.charAt(0).toUpperCase();
              return (
                <FlatMagnet key={bm.id} strength={3}>
                  <FlatClickSpark className="rounded-xl">
                    <button
                      type="button"
                      onClick={() => onSearchOrNavigate(bm.url)}
                      className="w-full p-2.5 rounded-xl bg-[#1E2229] border border-[#2A2F3A] hover:border-[#F59E0B] active:bg-[#252A34] flex flex-col items-center gap-2 transition-colors"
                    >
                      <span className="h-10 w-10 rounded-xl bg-[#121417] border border-[#2A2F3A] flex items-center justify-center text-sm font-bold font-mono text-[#F59E0B]">
                        {initial}
                      </span>
                      <span className="w-full truncate text-[11px] font-medium text-[#F3F4F6] text-center">
                        {bm.title}
                      </span>
                    </button>
                  </FlatClickSpark>
                </FlatMagnet>
              );
            })}
          </div>
        </div>

        {/* Turbo Engine & Privacy Telemetry Card (Magic UI flat primitives) */}
        <FlatStatusCard className="p-3.5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#F3F4F6]">
              محرك Super Broswer
            </span>
            <FlatTickerBadge
              label={`${defaultThreads} مسار متوازي`}
              accent
              dot={activeDownloadsCount > 0}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="rounded-lg bg-[#121417] border border-[#2A2F3A] p-2.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>الحماية</span>
              </div>
              <span className="text-sm font-bold font-mono text-[#F3F4F6] ltr-inline">
                {adBlockEnabled ? blockedAdsCount : 'OFF'}
              </span>
              <span className="text-[10px] text-[#6B7280]">إعلان محظور</span>
            </div>

            <div className="rounded-lg bg-[#121417] border border-[#2A2F3A] p-2.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <Moon className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>الذاكرة</span>
              </div>
              <span className="text-sm font-bold font-mono text-[#F3F4F6] ltr-inline">
                {sleepingTabsCount}
              </span>
              <span className="text-[10px] text-[#6B7280]">تبويب نائم</span>
            </div>

            <div className="rounded-lg bg-[#121417] border border-[#2A2F3A] p-2.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <Download className="h-3.5 w-3.5 text-[#22C55E]" />
                <span>التنزيلات</span>
              </div>
              <span className="text-sm font-bold font-mono text-[#F3F4F6] ltr-inline">
                {activeDownloadsCount}
              </span>
              <span className="text-[10px] text-[#6B7280]">نشط الآن</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <AffectButton
              size="sm"
              variant="accent"
              className="flex-1"
              onClick={() => onAddDownloadUrl('')}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>تنزيل من رابط</span>
            </AffectButton>
            <AffectButton
              size="sm"
              variant="surface"
              className="flex-1"
              onClick={onOpenDownloads}
            >
              <Download className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>مدير التنزيلات</span>
            </AffectButton>
            <AffectButton
              size="sm"
              variant="surface"
              onClick={onOpenTabs}
              title="مبدل التبويبات"
            >
              <Layers className="h-3.5 w-3.5" />
            </AffectButton>
          </div>
        </FlatStatusCard>
      </div>
    </div>
  );
};
