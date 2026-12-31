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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Bookmark,
  GripVertical,
  Plus,
  Search,
  Trash2,
  X,
  ExternalLink,
} from 'lucide-react';
import type { BookmarkItem } from '@/types/browser';
import { AffectButton } from '@/components/ui/affect-button';
import { MOTION_TRANSITIONS } from '@/lib/easing';
import { cn, extractHost } from '@/lib/utils';

interface BookmarksViewProps {
  open: boolean;
  bookmarks: BookmarkItem[];
  onClose: () => void;
  onOpenUrl: (url: string, inNewTab?: boolean) => void;
  onAddBookmark: (title: string, url: string) => void;
  onRemoveBookmark: (id: string) => void;
  onReorderBookmarks: (oldIndex: number, newIndex: number) => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  open,
  bookmarks,
  onClose,
  onOpenUrl,
  onAddBookmark,
  onRemoveBookmark,
  onReorderBookmarks,
}) => {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } })
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bookmarks;
    return bookmarks.filter(
      (b) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q)
    );
  }, [bookmarks, search]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = bookmarks.findIndex((b) => b.id === active.id);
    const newIndex = bookmarks.findIndex((b) => b.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorderBookmarks(oldIndex, newIndex);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    onAddBookmark(newTitle, newUrl);
    setNewTitle('');
    setNewUrl('');
    setShowAdd(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={MOTION_TRANSITIONS.panel}
          className="fixed inset-0 z-50 bg-[#121417] flex flex-col pt-safe pb-safe"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#1E2229] border-b border-[#2A2F3A] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Bookmark className="h-5 w-5 text-[#F59E0B]" />
              <h2 className="text-base font-bold text-[#F3F4F6]">الإشارات المرجعية</h2>
              <span className="text-xs font-mono text-[#9CA3AF] ltr-inline">
                ({bookmarks.length})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <AffectButton
                size="sm"
                variant="accent"
                onClick={() => setShowAdd((v) => !v)}
              >
                <Plus className="h-4 w-4" />
                <span>إضافة</span>
              </AffectButton>
              <AffectButton size="icon" variant="toolbar" onClick={onClose}>
                <X className="h-5 w-5" />
              </AffectButton>
            </div>
          </div>

          {/* Search & Quick Add */}
          <div className="p-3 border-b border-[#2A2F3A] space-y-2.5 bg-[#121417]">
            <div className="flex items-center h-10 rounded-xl bg-[#1E2229] border border-[#2A2F3A] focus-within:border-[#F59E0B] px-3 gap-2">
              <Search className="h-4 w-4 text-[#6B7280] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث في الإشارات المرجعية..."
                className="flex-1 bg-transparent text-sm text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none"
              />
            </div>

            {showAdd && (
              <form
                onSubmit={handleCreate}
                className="p-3 rounded-xl bg-[#1E2229] border border-[#F59E0B]/50 space-y-2"
              >
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="اسم الموقع (مثال: Google فلسطين)"
                  className="w-full h-9 px-3 rounded-lg bg-[#121417] border border-[#2A2F3A] text-sm text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#F59E0B]"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://www.google.ps"
                  className="w-full h-9 px-3 rounded-lg bg-[#121417] border border-[#2A2F3A] ltr-text font-mono text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#F59E0B]"
                />
                <div className="flex justify-end gap-2">
                  <AffectButton
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowAdd(false)}
                  >
                    إلغاء
                  </AffectButton>
                  <AffectButton type="submit" size="sm" variant="accent">
                    حفظ الإشارة
                  </AffectButton>
                </div>
              </form>
            )}
          </div>

          {/* Sortable Bookmarks List */}
          <div className="flex-1 overflow-y-auto p-3">
            {!search && (
              <p className="text-[11px] text-[#6B7280] mb-2">
                اسحب أي إشارة مرجعية لإعادة ترتيب القائمة
              </p>
            )}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={filtered.map((b) => b.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2 pb-12">
                  {filtered.map((bm) => (
                    <SortableBookmarkRow
                      key={bm.id}
                      bookmark={bm}
                      dragEnabled={!search}
                      onOpen={() => {
                        onOpenUrl(bm.url, false);
                        onClose();
                      }}
                      onOpenNewTab={() => {
                        onOpenUrl(bm.url, true);
                        onClose();
                      }}
                      onDelete={() => onRemoveBookmark(bm.id)}
                    />
                  ))}
                  {filtered.length === 0 && (
                    <div className="py-12 text-center text-sm text-[#6B7280]">
                      لا توجد إشارات مرجعية مطابقة
                    </div>
                  )}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface SortableBookmarkRowProps {
  bookmark: BookmarkItem;
  dragEnabled: boolean;
  onOpen: () => void;
  onOpenNewTab: () => void;
  onDelete: () => void;
}

const SortableBookmarkRow: React.FC<SortableBookmarkRowProps> = ({
  bookmark,
  dragEnabled,
  onOpen,
  onOpenNewTab,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: bookmark.id, disabled: !dragEnabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : 1,
  };

  const host = extractHost(bookmark.url);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'p-2.5 rounded-xl bg-[#1E2229] border border-[#2A2F3A] flex items-center gap-2.5',
        isDragging && 'border-[#F59E0B] bg-[#252A34]'
      )}
    >
      {dragEnabled && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="p-1 text-[#6B7280] hover:text-[#F3F4F6] cursor-grab active:cursor-grabbing touch-none shrink-0"
          aria-label="ترتيب"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}

      <span className="h-9 w-9 rounded-lg bg-[#121417] border border-[#2A2F3A] flex items-center justify-center text-xs font-bold font-mono text-[#F59E0B] shrink-0">
        {host.charAt(0).toUpperCase()}
      </span>

      <button
        type="button"
        onClick={onOpen}
        className="flex-1 min-w-0 text-right"
      >
        <p className="text-sm font-medium text-[#F3F4F6] truncate">{bookmark.title}</p>
        <p className="ltr-text text-[11px] font-mono text-[#9CA3AF] truncate">
          {bookmark.url}
        </p>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <AffectButton
          size="icon"
          variant="toolbar"
          onClick={onOpenNewTab}
          title="فتح في تبويب جديد"
        >
          <ExternalLink className="h-4 w-4 text-[#9CA3AF]" />
        </AffectButton>
        <AffectButton
          size="icon"
          variant="toolbar"
          onClick={onDelete}
          title="حذف"
        >
          <Trash2 className="h-4 w-4 text-[#EF4444]" />
        </AffectButton>
      </div>
    </div>
  );
};
