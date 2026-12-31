import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pause, Play, ChevronUp } from 'lucide-react';
import type { DownloadItem } from '@/types/browser';
import { FlatFrostedGlass } from '@/components/ui/flat-frosted-glass';
import { AnimatedDownloadIcon } from '@/components/ui/animate-icons';
import { SpeedCounter, ThreadCounter } from '@/components/ui/number-counter';
import { FlatProgressBar } from '@/components/ui/magic-ui';
import { MOTION_TRANSITIONS } from '@/lib/easing';

interface FloatingDownloadPillProps {
  downloads: DownloadItem[];
  hidden: boolean;
  onExpand: () => void;
  onTogglePause: (item: DownloadItem) => void;
}

export const FloatingDownloadPill: React.FC<FloatingDownloadPillProps> = ({
  downloads,
  hidden,
  onExpand,
  onTogglePause,
}) => {
  const activeList = downloads.filter(
    (d) => d.status === 'downloading' || d.status === 'queued' || d.status === 'paused'
  );
  const primary = activeList.find((d) => d.status === 'downloading') ?? activeList[0];

  const totalSpeed = activeList.reduce((sum, d) => sum + (d.speedBytesPerSec || 0), 0);
  const totalThreads = activeList.reduce((sum, d) => sum + (d.activeThreads || 0), 0);
  const pct =
    primary && primary.totalBytes > 0
      ? Math.round((primary.downloadedBytes / primary.totalBytes) * 100)
      : 0;

  return (
    <AnimatePresence>
      {!hidden && primary && (
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 28, scale: 0.96 }}
          transition={MOTION_TRANSITIONS.bottomSheet}
          className="fixed bottom-4 inset-x-3 z-30 max-w-md mx-auto pb-safe"
        >
          <FlatFrostedGlass cornerRadius={18}>
            <div className="px-3 py-2.5 flex flex-col gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onExpand}
                  className="h-9 w-9 rounded-xl bg-[#2B2417] border border-[#F59E0B]/40 flex items-center justify-center text-[#F59E0B] shrink-0"
                  aria-label="فتح مدير التنزيلات"
                >
                  <AnimatedDownloadIcon
                    active={primary.status === 'downloading'}
                    paused={primary.status === 'paused'}
                    size={17}
                  />
                </button>

                <button
                  type="button"
                  onClick={onExpand}
                  className="flex-1 min-w-0 text-right"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="ltr-text text-xs font-medium font-mono text-[#F3F4F6] truncate">
                      {primary.fileName}
                    </span>
                    <span className="ltr-inline text-[11px] font-mono text-[#F59E0B] shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-3 text-[11px] text-[#9CA3AF]">
                    <SpeedCounter
                      bytesPerSec={totalSpeed}
                      className="text-[#F59E0B] font-semibold"
                    />
                    <ThreadCounter threads={totalThreads} />
                    {activeList.length > 1 && (
                      <span className="text-[10px] text-[#9CA3AF]">
                        +{activeList.length - 1} أخرى
                      </span>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePause(primary);
                    }}
                    className="h-8 w-8 rounded-lg bg-[#121417] border border-[#2A2F3A] hover:border-[#F59E0B] flex items-center justify-center text-[#F3F4F6]"
                    aria-label={primary.status === 'downloading' ? 'إيقاف مؤقت' : 'استئناف'}
                  >
                    {primary.status === 'downloading' ? (
                      <Pause className="h-3.5 w-3.5 text-[#F59E0B]" />
                    ) : (
                      <Play className="h-3.5 w-3.5 text-[#22C55E]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onExpand}
                    className="h-8 w-8 rounded-lg bg-[#121417] border border-[#2A2F3A] flex items-center justify-center text-[#9CA3AF] hover:text-[#F3F4F6]"
                    aria-label="توسيع"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <FlatProgressBar
                progress={pct}
                chunks={primary.chunks}
                status={
                  primary.status === 'downloading'
                    ? 'downloading'
                    : primary.status === 'paused'
                      ? 'paused'
                      : 'queued'
                }
                height="xs"
              />
            </div>
          </FlatFrostedGlass>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
