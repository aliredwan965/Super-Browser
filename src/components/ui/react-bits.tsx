import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { BEZIER_CURVES } from '@/lib/easing';

/**
 * React Bits-inspired lightweight micro-interactions for the New Tab page.
 * Strictly flat solid colors, mobile-first performance, zero gradients.
 */

interface FlatSplitTextProps {
  text: string;
  className?: string;
  accentIndex?: number;
}

export const FlatSplitText: React.FC<FlatSplitTextProps> = ({
  text,
  className,
  accentIndex,
}) => {
  const words = text.split(' ');
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-2', className)}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.24,
            delay: idx * 0.06,
            ease: BEZIER_CURVES.tabSwitcher,
          }}
          className={cn(idx === accentIndex && 'text-[#F59E0B]')}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

interface Spark {
  id: number;
  x: number;
  y: number;
}

interface FlatClickSparkProps {
  children: React.ReactNode;
  className?: string;
  sparkColor?: string;
}

export const FlatClickSpark: React.FC<FlatClickSparkProps> = ({
  children,
  className,
  sparkColor = '#F59E0B',
}) => {
  const [sparks, setSparks] = useState<Spark[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now() + Math.random();
    setSparks((prev) => [...prev.slice(-3), { id, x, y }]);
    window.setTimeout(() => {
      setSparks((prev) => prev.filter((s) => s.id !== id));
    }, 340);
  };

  const angles = [0, 60, 120, 180, 240, 300];

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      className={cn('relative overflow-hidden', className)}
    >
      {children}
      <AnimatePresence>
        {sparks.map((spark) => (
          <div
            key={spark.id}
            className="pointer-events-none absolute inset-0"
          >
            {angles.map((angle) => {
              const rad = (angle * Math.PI) / 180;
              return (
                <motion.span
                  key={angle}
                  initial={{
                    x: spark.x,
                    y: spark.y,
                    opacity: 1,
                    scale: 1,
                  }}
                  animate={{
                    x: spark.x + Math.cos(rad) * 18,
                    y: spark.y + Math.sin(rad) * 18,
                    opacity: 0,
                    scale: 0.4,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: BEZIER_CURVES.tabSwitcher }}
                  style={{ backgroundColor: sparkColor }}
                  className="absolute h-1 w-1 rounded-full"
                />
              );
            })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
};

interface FlatMagnetProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export const FlatMagnet: React.FC<FlatMagnetProps> = ({
  children,
  className,
  strength = 4,
}) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x: relX * strength * 2, y: relY * strength * 2 });
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ duration: 0.16, ease: BEZIER_CURVES.omniboxFocus }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
