import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { BEZIER_CURVES } from '@/lib/easing';

/**
 * Magic UI-inspired flat progress, multi-chunk thread bar, and status cards.
 * Strictly FLAT solid colors — ZERO linear-gradients, radial-gradients, or glows.
 */

interface FlatProgressBarProps {
  progress: number; // 0..100
  chunks?: number[]; // optional per-chunk 0..100 array for 1DM multi-thread visualization
  status?: 'downloading' | 'paused' | 'completed' | 'error' | 'queued';
  className?: string;
  height?: 'xs' | 'sm' | 'md';
}

export const FlatProgressBar: React.FC<FlatProgressBarProps> = ({
  progress,
  chunks,
  status = 'downloading',
  className,
  height = 'sm',
}) => {
  const clamped = Math.max(0, Math.min(100, progress));
  const barColor =
    status === 'completed'
      ? 'bg-[#22C55E]'
      : status === 'error'
        ? 'bg-[#EF4444]'
        : status === 'paused'
          ? 'bg-[#6B7280]'
          : 'bg-[#F59E0B]';

  const heightClass = height === 'xs' ? 'h-1' : height === 'md' ? 'h-2.5' : 'h-1.5';

  if (chunks && chunks.length > 1) {
    return (
      <div
        dir="ltr"
        className={cn(
          'w-full flex items-center gap-[2px] rounded-sm overflow-hidden bg-[#121417] p-[1px] border border-[#2A2F3A]',
          height === 'md' ? 'h-3' : 'h-2',
          className
        )}
        aria-label={`Progress ${Math.round(clamped)}%`}
      >
        {chunks.map((chunkPct, idx) => (
          <div
            key={idx}
            className="flex-1 h-full bg-[#1E2229] overflow-hidden rounded-[1px]"
          >
            <motion.div
              className={cn('h-full', barColor)}
              initial={false}
              animate={{ width: `${Math.max(0, Math.min(100, chunkPct))}%` }}
              transition={{ duration: 0.25, ease: BEZIER_CURVES.chromePanel }}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      className={cn(
        'w-full overflow-hidden rounded-full bg-[#121417] border border-[#2A2F3A]',
        heightClass,
        className
      )}
    >
      <motion.div
        className={cn('h-full rounded-full', barColor)}
        initial={false}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.22, ease: BEZIER_CURVES.chromePanel }}
      />
    </div>
  );
};

interface FlatStatusCardProps extends React.HTMLAttributes<HTMLDivElement> {
  highlighted?: boolean;
  children: React.ReactNode;
}

export const FlatStatusCard: React.FC<FlatStatusCardProps> = ({
  highlighted = false,
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'relative rounded-xl bg-[#1E2229] border transition-colors duration-150 overflow-hidden',
        highlighted ? 'border-[#F59E0B]' : 'border-[#2A2F3A]',
        className
      )}
      {...props}
    >
      {highlighted && (
        <motion.div
          layoutId="active-card-accent"
          className="absolute top-0 inset-x-0 h-[2px] bg-[#F59E0B]"
          transition={{ duration: 0.2, ease: BEZIER_CURVES.chromePanel }}
        />
      )}
      {children}
    </div>
  );
};

interface FlatTickerBadgeProps {
  label: string;
  accent?: boolean;
  dot?: boolean;
  className?: string;
}

export const FlatTickerBadge: React.FC<FlatTickerBadgeProps> = ({
  label,
  accent = false,
  dot = false,
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium border',
      accent
        ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]/40'
        : 'bg-[#121417] text-[#9CA3AF] border-[#2A2F3A]',
      className
    )}
  >
    {dot && (
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          accent ? 'bg-[#F59E0B] animate-pulse' : 'bg-[#6B7280]'
        )}
      />
    )}
    {label}
  </span>
);
