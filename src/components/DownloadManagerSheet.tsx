import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clipboard } from '@capacitor/clipboard';
import {
  Download,
  FolderOpen,
  Link2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
  ClipboardPaste,
  Gauge,
  Cpu,
} from 'lucide-react';
import type { DownloadItem } from '@/types/browser';
import { AffectButton } from '@/components/ui/affect-button';
import { AnimatedDownloadIcon } from '@/components/ui/animate-icons';
import {
  FlatProgressBar,
  FlatStatusCard,
  FlatTickerBadge,
} from '@/components/ui/magic-ui';
import {
  EtaCounter,
  SizeCounter,
  SpeedCounter,
  ThreadCounter,
} from '@/components/ui/number-counter';
import { MOTION_TRANSITIONS } from '@/lib/easing';
import { cn, extractFileNameFromUrl } from '@/lib/utils';

interface DownloadManagerSheetProps {
  open: boolean;
  downloads: DownloadItem[];
  defaultThreads: number;
  defaultSpeedLimitKbps: number;
  onClose: () => void;
  onOpenAddModal: () => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onOpenFile: (id: string) => void;
}

export const DownloadManagerSheet: React.FC<DownloadManagerSheetProps> = ({
  open,
  downloads,
  defaultThreads,
  defaultSpeedLimitKbps,
  onClose,
  onOpenAddModal,
  onPause,
  onResume,
  onCancel,
  onOpenFile,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const activeItems = downloads.filter(
    (d) => d.status === 'downloading' || d.status === 'queued' || d.status === 'paused' || d.status === 'error'
  );
  const completedItems = downloads.filter((d) => d.status === 'completed');

  const visible =
    filter === 'active'
      ? activeItems
      : filter === 'completed'
        ? completedItems
        : downloads;

  const totalSpeed = activeItems.reduce((sum, d) => sum + (d.speedBytesPerSec || 0), 0);
  const totalActiveThreads = activeItems.reduce((sum, d) => sum + (d.activeThreads || 0), 0);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 28 }}
          transition={MOTION_TRANSITIONS.bottomSheet}
          className="fixed inset-0 z-50 bg-[#121417] flex flex-col pt-safe pb-safe"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#1E2229] border-b border-[#2A2F3A] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#2B2417] border border-[#F59E0B]/40 flex items-center justify-center text-[#F59E0B]">
                <AnimatedDownloadIcon active={totalSpeed > 0} size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#F3F4F6]">مدير التنزيلات السريع</h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  محرك متعدد المسارات (8–16 خيط · استئناف SQLite)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <AffectButton size="sm" variant="accent" onClick={onOpenAddModal}>
                <Plus className="h-4 w-4" />
                <span>رابط جديد</span>
              </AffectButton>
              <AffectButton size="icon" variant="toolbar" onClick={onClose}>
                <X className="h-5 w-5" />
              </AffectButton>
            </div>
          </div>

          {/* Live Global Telemetry Bar */}
          <div className="px-4 py-2.5 bg-[#1E2229]/60 border-b border-[#2A2F3A] grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-[#121417] border border-[#2A2F3A] px-2.5 py-2">
              <span className="text-[10px] text-[#9CA3AF] block">السرعة الإجمالية</span>
              <SpeedCounter
                bytesPerSec={totalSpeed}
                className="text-sm font-bold text-[#F59E0B]"
              />
            </div>
            <div className="rounded-lg bg-[#121417] border border-[#2A2F3A] px-2.5 py-2">
              <span className="text-[10px] text-[#9CA3AF] block">المسارات النشطة</span>
              <ThreadCounter
                threads={totalActiveThreads}
                className="text-sm font-bold text-[#F3F4F6]"
              />
            </div>
            <div className="rounded-lg bg-[#121417] border border-[#2A2F3A] px-2.5 py-2">
              <span className="text-[10px] text-[#9CA3AF] block">حد السرعة</span>
              <span className="ltr-inline text-xs font-mono font-semibold text-[#F3F4F6]">
                {defaultSpeedLimitKbps > 0 ? `${defaultSpeedLimitKbps} KB/s` : 'مفتوح'}
              </span>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 border-b border-[#2A2F3A] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  ['all', `الكل (${downloads.length})`],
                  ['active', `نشط (${activeItems.length})`],
                  ['completed', `مكتمل (${completedItems.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-medium border transition-colors',
                    filter === key
                      ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                      : 'bg-[#1E2229] text-[#9CA3AF] border-[#2A2F3A]'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-[#6B7280] ltr-inline font-mono">
              {defaultThreads}T default
            </span>
          </div>

          {/* Download Queue List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {visible.map((item) => (
              <DownloadRowCard
                key={item.id}
                item={item}
                onPause={() => onPause(item.id)}
                onResume={() => onResume(item.id)}
                onCancel={() => onCancel(item.id)}
                onOpenFile={() => onOpenFile(item.id)}
              />
            ))}

            {visible.length === 0 && (
              <div className="py-16 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-2xl bg-[#1E2229] border border-[#2A2F3A] flex items-center justify-center text-[#6B7280]">
                  <Download className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#F3F4F6]">لا توجد تنزيلات حالياً</p>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    أضف رابطاً مباشراً أو ابدأ التنزيل من أي صفحة ويب للاستفادة من المحرك متعدد المسارات
                  </p>
                </div>
                <AffectButton size="md" variant="accent" onClick={onOpenAddModal}>
                  <Link2 className="h-4 w-4" />
                  <span>إضافة رابط للتنزيل</span>
                </AffectButton>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface DownloadRowCardProps {
  item: DownloadItem;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onOpenFile: () => void;
}

const DownloadRowCard: React.FC<DownloadRowCardProps> = ({
  item,
  onPause,
  onResume,
  onCancel,
  onOpenFile,
}) => {
  const pct =
    item.totalBytes > 0
      ? Math.min(100, Math.round((item.downloadedBytes / item.totalBytes) * 100))
      : item.status === 'completed'
        ? 100
        : 0;

  const statusLabel: Record<DownloadItem['status'], string> = {
    queued: 'قيد الانتظار',
    downloading: 'جاري التنزيل',
    paused: 'متوقف مؤقتاً',
    completed: 'مكتمل',
    error: 'خطأ في الاتصال',
    cancelled: 'ملغي',
  };

  return (
    <FlatStatusCard
      highlighted={item.status === 'downloading'}
      className="p-3 flex flex-col gap-2.5"
    >
      {/* File name & URL (strictly LTR) */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="ltr-text text-[13px] font-semibold font-mono text-[#F3F4F6] truncate">
            {item.fileName}
          </p>
          <p className="ltr-text text-[11px] font-mono text-[#6B7280] truncate mt-0.5">
            {item.url}
          </p>
        </div>
        <FlatTickerBadge
          label={statusLabel[item.status]}
          accent={item.status === 'downloading'}
          dot={item.status === 'downloading'}
        />
      </div>

      {/* Multi-chunk 1DM progress visualizer */}
      <FlatProgressBar
        progress={pct}
        chunks={item.chunks}
        status={
          item.status === 'completed'
            ? 'completed'
            : item.status === 'error'
              ? 'error'
              : item.status === 'paused'
                ? 'paused'
                : 'downloading'
        }
        height="md"
      />

      {/* Live NumberFlow Telemetry Row */}
      <div className="grid grid-cols-4 gap-1.5 text-[11px] bg-[#121417] border border-[#2A2F3A] rounded-lg px-2.5 py-2">
        <div>
          <span className="text-[10px] text-[#6B7280] block">السرعة</span>
          <SpeedCounter
            bytesPerSec={item.speedBytesPerSec}
            className="text-[#F59E0B] font-semibold"
          />
        </div>
        <div>
          <span className="text-[10px] text-[#6B7280] block">الحجم</span>
          <div className="ltr-inline flex items-baseline gap-0.5 text-[#F3F4F6]">
            <SizeCounter bytes={item.downloadedBytes} />
            <span className="text-[#6B7280]">/</span>
            <SizeCounter bytes={item.totalBytes} />
          </div>
        </div>
        <div>
          <span className="text-[10px] text-[#6B7280] block">المسارات</span>
          <ThreadCounter
            threads={item.status === 'downloading' ? item.activeThreads : item.threadCount}
            className="text-[#F3F4F6]"
          />
        </div>
        <div>
          <span className="text-[10px] text-[#6B7280] block">المتبقي</span>
          <EtaCounter seconds={item.etaSeconds} className="text-[#F3F4F6]" />
        </div>
      </div>

      {item.errorMessage && (
        <p className="ltr-text text-[11px] font-mono text-[#EF4444] bg-[#26181A] border border-[#EF4444]/30 rounded-lg px-2.5 py-1.5">
          {item.errorMessage}
        </p>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-2">
        <span className="ltr-inline text-[11px] font-mono text-[#9CA3AF]">
          {pct}% · {item.supportsRanges ? `${item.threadCount} Range Chunks` : 'Single Stream'}
        </span>

        <div className="flex items-center gap-1.5">
          {item.status === 'downloading' && (
            <AffectButton size="sm" variant="surface" onClick={onPause}>
              <Pause className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>إيقاف</span>
            </AffectButton>
          )}
          {(item.status === 'paused' || item.status === 'error') && (
            <AffectButton size="sm" variant="accent" onClick={onResume}>
              {item.status === 'error' ? (
                <RotateCcw className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{item.status === 'error' ? 'إعادة المحاولة' : 'استئناف'}</span>
            </AffectButton>
          )}
          {item.status === 'completed' && (
            <AffectButton size="sm" variant="accent" onClick={onOpenFile}>
              <FolderOpen className="h-3.5 w-3.5" />
              <span>فتح الملف</span>
            </AffectButton>
          )}
          <AffectButton size="sm" variant="danger" onClick={onCancel} aria-label="حذف">
            <Trash2 className="h-3.5 w-3.5" />
          </AffectButton>
        </div>
      </div>
    </FlatStatusCard>
  );
};

/* ---------- Add Download from URL Modal ---------- */

interface AddDownloadModalProps {
  open: boolean;
  initialUrl: string;
  defaultThreads: number;
  defaultSpeedLimitKbps: number;
  onClose: () => void;
  onStartDownload: (
    url: string,
    fileName?: string,
    threads?: number,
    speedLimitKbps?: number
  ) => void;
}

export const AddDownloadModal: React.FC<AddDownloadModalProps> = ({
  open,
  initialUrl,
  defaultThreads,
  defaultSpeedLimitKbps,
  onClose,
  onStartDownload,
}) => {
  const [url, setUrl] = useState(initialUrl);
  const [fileName, setFileName] = useState('');
  const [threads, setThreads] = useState(defaultThreads);
  const [speedLimit, setSpeedLimit] = useState(defaultSpeedLimitKbps);

  useEffect(() => {
    if (open) {
      setUrl(initialUrl);
      setFileName(initialUrl ? extractFileNameFromUrl(initialUrl) : '');
      setThreads(defaultThreads);
      setSpeedLimit(defaultSpeedLimitKbps);
    }
  }, [open, initialUrl, defaultThreads, defaultSpeedLimitKbps]);

  const handlePaste = async () => {
    try {
      const { value } = await Clipboard.read();
      if (value) {
        const clean = value.trim();
        setUrl(clean);
        if (!fileName) setFileName(extractFileNameFromUrl(clean));
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    onStartDownload(url.trim(), fileName.trim() || undefined, threads, speedLimit);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={MOTION_TRANSITIONS.bottomSheet}
            className="fixed inset-x-3 bottom-4 z-50 max-w-md mx-auto rounded-2xl bg-[#1E2229] border border-[#2A2F3A] p-4 pb-safe"
          >
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-[#F59E0B]" />
                <h3 className="text-sm font-bold text-[#F3F4F6]">إضافة تنزيل من رابط مباشر</h3>
              </div>
              <AffectButton size="icon" variant="toolbar" onClick={onClose}>
                <X className="h-4 w-4" />
              </AffectButton>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* URL Field (Strict LTR) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-[#9CA3AF]">رابط الملف (URL)</label>
                  <button
                    type="button"
                    onClick={handlePaste}
                    className="text-[11px] text-[#F59E0B] flex items-center gap-1 hover:underline"
                  >
                    <ClipboardPaste className="h-3 w-3" />
                    <span>لصق من الحافظة</span>
                  </button>
                </div>
                <input
                  type="url"
                  dir="ltr"
                  required
                  value={url}
                  onChange={(e) => {
                    const next = e.target.value;
                    setUrl(next);
                    if (!fileName || fileName === extractFileNameFromUrl(url)) {
                      setFileName(next.startsWith('http') ? extractFileNameFromUrl(next) : '');
                    }
                  }}
                  placeholder="https://example.com/archive.zip"
                  className="w-full h-10 px-3 rounded-xl bg-[#121417] border border-[#2A2F3A] focus:border-[#F59E0B] ltr-text font-mono text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none"
                />
              </div>

              {/* File name (Strict LTR) */}
              <div>
                <label className="text-xs text-[#9CA3AF] block mb-1">اسم الملف</label>
                <input
                  type="text"
                  dir="ltr"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="file-name.zip"
                  className="w-full h-10 px-3 rounded-xl bg-[#121417] border border-[#2A2F3A] focus:border-[#F59E0B] ltr-text font-mono text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none"
                />
              </div>

              {/* Parallel Threads 8-16 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>عدد المسارات المتوازية (HTTP Range)</span>
                  </label>
                  <span className="ltr-inline text-xs font-mono font-bold text-[#F59E0B]">
                    {threads} Threads
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[8, 12, 16].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setThreads(n)}
                      className={cn(
                        'h-9 rounded-lg border text-xs font-mono font-semibold transition-colors',
                        threads === n
                          ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                          : 'bg-[#121417] text-[#9CA3AF] border-[#2A2F3A]'
                      )}
                    >
                      {n} مسارات
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed Limit */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>محدد السرعة</span>
                  </label>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    [0, 'مفتوح'],
                    [512, '512K'],
                    [2048, '2MB/s'],
                    [5120, '5MB/s'],
                  ].map(([val, label]) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => setSpeedLimit(Number(val))}
                      className={cn(
                        'h-8 rounded-lg border text-[11px] font-mono transition-colors',
                        speedLimit === val
                          ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                          : 'bg-[#121417] text-[#9CA3AF] border-[#2A2F3A]'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 flex items-center gap-2">
                <AffectButton type="submit" variant="accent" size="lg" className="flex-1">
                  <Download className="h-4 w-4" />
                  <span>بدء التنزيل السريع</span>
                </AffectButton>
                <AffectButton type="button" variant="surface" size="lg" onClick={onClose}>
                  إلغاء
                </AffectButton>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
