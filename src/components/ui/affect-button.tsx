import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { BEZIER_CURVES } from '@/lib/easing';

/**
 * Affect UI-inspired flat interactive button/control for Chrome toolbar & panels.
 * Strictly flat colors (#1E2229 / #252A34 / #F59E0B), subtle tactile micro-response, zero gradients.
 */
interface AffectButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'toolbar' | 'surface' | 'accent' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  active?: boolean;
  activeDot?: boolean;
}

export const AffectButton = React.forwardRef<HTMLButtonElement, AffectButtonProps>(
  (
    {
      className,
      variant = 'toolbar',
      size = 'md',
      active = false,
      activeDot = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const variantStyles: Record<NonNullable<AffectButtonProps['variant']>, string> = {
      toolbar: cn(
        'bg-transparent text-[#F3F4F6] hover:bg-[#252A34] active:bg-[#2A2F3A] border border-transparent',
        active && 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]/40'
      ),
      surface: cn(
        'bg-[#1E2229] text-[#F3F4F6] border border-[#2A2F3A] hover:bg-[#252A34] hover:border-[#384050]',
        active && 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
      ),
      accent:
        'bg-[#F59E0B] text-[#121417] font-semibold border border-[#F59E0B] hover:bg-[#D97706] hover:border-[#D97706]',
      danger:
        'bg-[#26181A] text-[#EF4444] border border-[#EF4444]/40 hover:bg-[#EF4444] hover:text-[#121417]',
      ghost: cn(
        'bg-transparent text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1E2229] border border-transparent',
        active && 'text-[#F59E0B] bg-[#2B2417]'
      ),
    };

    const sizeStyles: Record<NonNullable<AffectButtonProps['size']>, string> = {
      sm: 'h-8 px-2.5 text-xs rounded-lg gap-1.5',
      md: 'h-10 px-3.5 text-sm rounded-xl gap-2',
      lg: 'h-11 px-4 text-sm rounded-xl gap-2',
      icon: 'h-9 w-9 rounded-full p-0',
    };

    return (
      <motion.button
        ref={ref}
        whileTap={disabled ? undefined : { scale: 0.94 }}
        transition={{ duration: 0.12, ease: BEZIER_CURVES.omniboxFocus }}
        disabled={disabled}
        className={cn(
          'relative inline-flex items-center justify-center select-none transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B] disabled:opacity-40 disabled:pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...(props as React.ComponentPropsWithoutRef<typeof motion.button>)}
      >
        {children}
        {activeDot && active && (
          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-[#F59E0B]" />
        )}
      </motion.button>
    );
  }
);

AffectButton.displayName = 'AffectButton';
