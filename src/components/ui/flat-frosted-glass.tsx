import React from 'react';
import LiquidGlass from 'liquid-glass-react';
import { cn } from '@/lib/utils';

/**
 * Strictly flat frosted glass surface built on liquid-glass-react.
 * Restricted exclusively to the floating download pill and context menus.
 * Enforces flat solid Charcoal tint (#1E2229/90) and 1px #2A2F3A border with ZERO gradients.
 */
interface FlatFrostedGlassProps {
  children: React.ReactNode;
  className?: string;
  cornerRadius?: number;
  padding?: string;
  onClick?: () => void;
}

export const FlatFrostedGlass: React.FC<FlatFrostedGlassProps> = ({
  children,
  className,
  cornerRadius = 16,
  padding = '0px',
  onClick,
}) => {
  return (
    <div
      className={cn(
        'super-flat-glass relative overflow-hidden bg-[#1E2229]/90 backdrop-blur-md border border-[#2A2F3A]',
        className
      )}
      style={{ borderRadius: `${cornerRadius}px` }}
      onClick={onClick}
    >
      <LiquidGlass
        displacementScale={14}
        blurAmount={0.08}
        saturation={105}
        aberrationIntensity={0}
        elasticity={0}
        cornerRadius={cornerRadius}
        padding={padding}
        style={{
          position: 'relative',
          top: 0,
          left: 0,
          transform: 'none',
          width: '100%',
        }}
      >
        <div className="w-full">{children}</div>
      </LiquidGlass>
    </div>
  );
};
