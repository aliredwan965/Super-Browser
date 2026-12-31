import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Plus, Trash2, Users, X } from 'lucide-react';
import type { ProfileId } from '@/types/browser';
import { BROWSER_PROFILES } from '@/store/useBrowserStore';
import { AffectButton } from '@/components/ui/affect-button';
import { MOTION_TRANSITIONS } from '@/lib/easing';
import { cn } from '@/lib/utils';

interface ProfilesSheetProps {
  open: boolean;
  activeProfile: ProfileId;
  onClose: () => void;
  onSelectProfile: (profileId: ProfileId) => void;
  onOpenTabInProfile: (profileId: ProfileId) => void;
  onClearProfileData: (profileId: ProfileId) => void;
}

export const ProfilesSheet: React.FC<ProfilesSheetProps> = ({
  open,
  activeProfile,
  onClose,
  onSelectProfile,
  onOpenTabInProfile,
  onClearProfileData,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60"
          />
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={MOTION_TRANSITIONS.bottomSheet}
            className="fixed inset-x-3 bottom-4 z-50 max-w-md mx-auto rounded-2xl bg-[#1E2229] border border-[#2A2F3A] p-4 pb-safe"
          >
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#F59E0B]" />
                <h3 className="text-sm font-bold text-[#F3F4F6]">الملفات والحاويات المعزولة</h3>
              </div>
              <AffectButton size="icon" variant="toolbar" onClick={onClose}>
                <X className="h-4 w-4" />
              </AffectButton>
            </div>

            <div className="space-y-2.5">
              {BROWSER_PROFILES.map((profile) => {
                const selected = profile.id === activeProfile;
                return (
                  <div
                    key={profile.id}
                    className={cn(
                      'p-3 rounded-xl bg-[#121417] border transition-colors',
                      selected ? 'border-[#F59E0B]' : 'border-[#2A2F3A]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProfile(profile.id);
                          onClose();
                        }}
                        className="flex-1 flex items-center gap-2.5 text-right"
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: profile.badgeColor }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-1.5">
                            <span>{profile.name}</span>
                            {selected && <Check className="h-3.5 w-3.5 text-[#F59E0B]" />}
                          </p>
                          <p className="text-[11px] text-[#9CA3AF]">{profile.description}</p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <AffectButton
                          size="sm"
                          variant="surface"
                          onClick={() => {
                            onOpenTabInProfile(profile.id);
                            onClose();
                          }}
                          title="تبويب جديد في هذا الملف"
                        >
                          <Plus className="h-3.5 w-3.5 text-[#F59E0B]" />
                        </AffectButton>
                        <AffectButton
                          size="sm"
                          variant="danger"
                          onClick={() => onClearProfileData(profile.id)}
                          title="مسح بيانات الملف"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </AffectButton>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
