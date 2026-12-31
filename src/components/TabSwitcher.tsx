import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  X,
  Moon,
  GripVertical,
  Globe,
  Compass,
} from 'lucide-react';
import type { BrowserTab, ProfileId } from '@/types/browser';
import { BROWSER_PROFILES } from '@/store/useBrowserStore';
import { AffectButton } from '@/components/ui/affect-button';
import { FlatTickerBadge } from '@/components/ui/magic-ui';
import { MOTION_TRANSITIONS } from '@/lib/easing';
import { cn, extractHost } from '@/lib/utils';

interface TabSwitcherProps {
  open: boolean;
  tabs: BrowserTab[];
  activeTabId: string;
  activeProfile: ProfileId;
  onClose: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: (profileId?: ProfileId) => void;
  onReorderTabs: (oldIndex: number, newIndex: number) => void;
  onSleepInactiveTabs: () => void;
}

export const TabSwitcher: React.FC<TabSwitcherProps> = ({
  open,
  tabs,
  activeTabId,
  activeProfile,
  onClose,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onReorderTabs,
  onSleepInactiveTabs,
}) => {
  const [filterProfile, setFilterProfile] = useState<ProfileId | 'all'>('all');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } })
  );

  const visibleTabs = useMemo(
    () =>
      filterProfile === 'all'
        ? tabs
        : tabs.filter((t) => t.profileId === filterProfile),
    [tabs, filterProfile]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = tabs.findIndex((t) => t.id === active.id);
    const newIndex = tabs.findIndex((t) => t.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorderTabs(oldIndex, newIndex);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={MOTION_TRANSITIONS.tabSwitcher}
          className="fixed inset-0 z-50 bg-[#121417] flex flex-col pt-safe pb-safe"
        >
          {/* Top Switcher Bar */}
          <div className="px-3 py-2.5 bg-[#1E2229] border-b border-[#2A2F3A] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AffectButton
                size="sm"
                variant="accent"
                onClick={() =>
                  onNewTab(filterProfile === 'all' ? activeProfile : filterProfile)
                }
              >
                <Plus className="h-4 w-4" />
                <span>تبويب جديد</span>
              </AffectButton>

              <AffectButton
                size="sm"
                variant="surface"
                onClick={onSleepInactiveTabs}
                title="تنويم التبويبات غير النشطة لتوفير الذاكرة"
              >
                <Moon className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="hidden xs:inline">تنويم الخلفية</span>
              </AffectButton>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[#9CA3AF] ltr-inline">
                {tabs.length}
              </span>
              <AffectButton
                size="icon"
                variant="toolbar"
                onClick={onClose}
                aria-label="إغلاق مبدل التبويبات"
              >
                <X className="h-5 w-5" />
              </AffectButton>
            </div>
          </div>

          {/* Profile Filter Bar */}
          <div className="px-3 py-2 bg-[#121417] border-b border-[#2A2F3A] flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterProfile('all')}
              className={cn(
                'shrink-0 px-3 py-1 rounded-lg text-xs font-medium border transition-colors',
                filterProfile === 'all'
                  ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                  : 'bg-[#1E2229] text-[#9CA3AF] border-[#2A2F3A]'
              )}
            >
              الكل ({tabs.length})
            </button>
            {BROWSER_PROFILES.map((profile) => {
              const count = tabs.filter((t) => t.profileId === profile.id).length;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setFilterProfile(profile.id)}
                  className={cn(
                    'shrink-0 px-3 py-1 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors',
                    filterProfile === profile.id
                      ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                      : 'bg-[#1E2229] text-[#9CA3AF] border-[#2A2F3A]'
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: profile.badgeColor }}
                  />
                  <span>
                    {profile.name} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sortable Chrome Tab Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            <p className="text-[11px] text-[#6B7280] mb-2.5">
              اسحب بطاقات التبويبات لإعادة ترتيبها
            </p>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={visibleTabs.map((t) => t.id)}
                strategy={rectSortingStrategy}
              >
                <div className="grid grid-cols-2 gap-3 pb-16">
                  {visibleTabs.map((tab) => (
                    <SortableTabCard
                      key={tab.id}
                      tab={tab}
                      isActive={tab.id === activeTabId}
                      onSelect={() => onSelectTab(tab.id)}
                      onClose={() => onCloseTab(tab.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface SortableTabCardProps {
  tab: BrowserTab;
  isActive: boolean;
  onSelect: () => void;
  onClose: () => void;
}

const SortableTabCard: React.FC<SortableTabCardProps> = ({
  tab,
  isActive,
  onSelect,
  onClose,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tab.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : 1,
  };

  const profile =
    BROWSER_PROFILES.find((p) => p.id === tab.profileId) ?? BROWSER_PROFILES[0];
  const isNewTab = tab.url === 'about:newtab';
  const host = extractHost(tab.url);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-xl bg-[#1E2229] border flex flex-col overflow-hidden transition-colors',
        isActive ? 'border-[#F59E0B] border-2' : 'border-[#2A2F3A]',
        isDragging && 'opacity-85 border-[#F59E0B]'
      )}
    >
      {/* Card Header */}
      <div className="px-2 py-2 bg-[#1E2229] border-b border-[#2A2F3A] flex items-center gap-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="p-0.5 text-[#6B7280] hover:text-[#F3F4F6] cursor-grab active:cursor-grabbing touch-none"
          aria-label="سحب لإعادة الترتيب"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: profile.badgeColor }}
        />

        <button
          type="button"
          onClick={onSelect}
          className="flex-1 min-w-0 text-right truncate text-xs font-medium text-[#F3F4F6]"
        >
          {tab.title}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="h-6 w-6 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#252A34] shrink-0"
          aria-label="إغلاق التبويب"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Card Preview Area */}
      <button
        type="button"
        onClick={onSelect}
        className="h-28 p-3 bg-[#121417] flex flex-col items-center justify-center gap-2 text-center hover:bg-[#171A20] transition-colors"
      >
        <div className="h-10 w-10 rounded-xl bg-[#1E2229] border border-[#2A2F3A] flex items-center justify-center">
          {isNewTab ? (
            <Compass className="h-5 w-5 text-[#F59E0B]" />
          ) : (
            <Globe className="h-5 w-5 text-[#9CA3AF]" />
          )}
        </div>
        <span className="ltr-text text-[11px] font-mono text-[#9CA3AF] truncate max-w-full">
          {isNewTab ? 'google.ps' : host}
        </span>
        {tab.isSleeping && (
          <FlatTickerBadge label="نائم · توفير RAM" />
        )}
      </button>
    </div>
  );
};
