import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Flat Glassmorphism surface for the 3-dot overflow menu and floating download pill.
 * Uses GPU-accelerated CSS backdrop-filter with WebKit prefix for smooth Android WebView
 * rendering, strictly flat semi-transparent Charcoal tint, subtle glass border, soft shadow,
 * fit-content sizing, and ZERO gradients or off-screen transforms.
 */
interface FlatFrostedGlassProps {
  children: React.ReactNode;
  className?: string;
  cornerRadius?: number;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export const FlatFrostedGlass: React.FC<FlatFrostedGlassProps> = ({
  children,
  className,
  cornerRadius = 16,
  style,
  onClick,
}) => {
  return (
    <div
      className={cn(
        'super-flat-glass relative flex flex-col items-stretch justify-start overflow-hidden',
        className
      )}
      style={{
        height: 'fit-content',
        borderRadius: `${cornerRadius}px`,
        background: 'rgba(30, 34, 41, 0.72)',
        backdropFilter: 'blur(20px) saturate(140%)',
        WebkitBackdropFilter: 'blur(20px) saturate(140%)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
        ...style,
      }}
      onClick={onClick}
    >
      {children}
    </div>
  );
};
