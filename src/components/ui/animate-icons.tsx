import React from 'react';
import { motion } from 'motion/react';
import { BEZIER_CURVES } from '@/lib/easing';

/**
 * Animate UI-inspired animated SVG icons for ad-block shield, bookmarks, and download states.
 * Strictly flat solid colors.
 */

interface AnimatedShieldIconProps {
  active: boolean;
  size?: number;
  className?: string;
}

export const AnimatedShieldIcon: React.FC<AnimatedShieldIconProps> = ({
  active,
  size = 18,
  className,
}) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    animate={{ scale: active ? [1, 1.12, 1] : 1 }}
    transition={{ duration: 0.25, ease: BEZIER_CURVES.tabSwitcher }}
  >
    <path
      d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
      fill={active ? 'rgba(245, 158, 11, 0.16)' : 'none'}
    />
    {active ? (
      <motion.path
        d="M9 12l2 2 4-4"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.24, ease: BEZIER_CURVES.chromePanel }}
      />
    ) : (
      <motion.path
        d="M4 4l16 16"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.2 }}
      />
    )}
  </motion.svg>
);

interface AnimatedBookmarkIconProps {
  saved: boolean;
  size?: number;
  className?: string;
}

export const AnimatedBookmarkIcon: React.FC<AnimatedBookmarkIconProps> = ({
  saved,
  size = 18,
  className,
}) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    animate={saved ? { scale: [1, 1.24, 0.96, 1] } : { scale: 1 }}
    transition={{ duration: 0.28, ease: BEZIER_CURVES.tabSwitcher }}
  >
    <path
      d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
      fill={saved ? '#F59E0B' : 'none'}
      stroke={saved ? '#F59E0B' : 'currentColor'}
    />
  </motion.svg>
);

interface AnimatedDownloadIconProps {
  active?: boolean;
  paused?: boolean;
  completed?: boolean;
  size?: number;
  className?: string;
}

export const AnimatedDownloadIcon: React.FC<AnimatedDownloadIconProps> = ({
  active = false,
  paused = false,
  completed = false,
  size = 18,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    {completed ? (
      <motion.path
        d="M8 11l3 3 5-6"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.24 }}
      />
    ) : (
      <motion.g
        animate={
          active && !paused
            ? { y: [0, 2.5, 0] }
            : { y: 0 }
        }
        transition={
          active && !paused
            ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.15 }
        }
      >
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </motion.g>
    )}
  </svg>
);
