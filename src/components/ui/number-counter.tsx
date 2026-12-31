import React from 'react';
import NumberFlow from '@number-flow/react';
import { cn, formatBytes, formatSpeed } from '@/lib/utils';

/**
 * @number-flow/react live animated numeric counters for Turbo Downloader metrics:
 * download speed (MB/s), downloaded size, active threads, and ETA.
 */

interface SpeedCounterProps {
  bytesPerSec: number;
  className?: string;
}

export const SpeedCounter: React.FC<SpeedCounterProps> = ({
  bytesPerSec,
  className,
}) => {
  const { value, unit } = formatSpeed(bytesPerSec);
  return (
    <span className={cn('ltr-inline inline-flex items-baseline gap-1 font-mono tabular-nums', className)}>
      <NumberFlow
        value={value}
        format={{ minimumFractionDigits: unit === 'MB/s' ? 2 : 1, maximumFractionDigits: 2 }}
      />
      <span className="text-[10px] text-[#9CA3AF]">{unit}</span>
    </span>
  );
};

interface SizeCounterProps {
  bytes: number;
  className?: string;
}

export const SizeCounter: React.FC<SizeCounterProps> = ({ bytes, className }) => {
  const { value, unit } = formatBytes(bytes);
  return (
    <span className={cn('ltr-inline inline-flex items-baseline gap-1 font-mono tabular-nums', className)}>
      <NumberFlow
        value={value}
        format={{ maximumFractionDigits: unit === 'MB' || unit === 'GB' ? 1 : 0 }}
      />
      <span className="text-[10px] text-[#9CA3AF]">{unit}</span>
    </span>
  );
};

interface ThreadCounterProps {
  threads: number;
  className?: string;
}

export const ThreadCounter: React.FC<ThreadCounterProps> = ({ threads, className }) => (
  <span className={cn('ltr-inline inline-flex items-baseline gap-0.5 font-mono tabular-nums', className)}>
    <NumberFlow value={threads} />
    <span className="text-[10px] text-[#9CA3AF]">T</span>
  </span>
);

interface EtaCounterProps {
  seconds: number;
  className?: string;
}

export const EtaCounter: React.FC<EtaCounterProps> = ({ seconds, className }) => {
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 359999) {
    return <span className={cn('ltr-inline font-mono text-[#6B7280]', className)}>--:--</span>;
  }
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  return (
    <span className={cn('ltr-inline inline-flex items-center font-mono tabular-nums', className)}>
      {hrs > 0 && (
        <>
          <NumberFlow value={hrs} format={{ minimumIntegerDigits: 2 }} />
          <span>:</span>
        </>
      )}
      <NumberFlow value={mins} format={{ minimumIntegerDigits: 2 }} />
      <span>:</span>
      <NumberFlow value={secs} format={{ minimumIntegerDigits: 2 }} />
    </span>
  );
};
