import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Cpu,
  Download,
  Gauge,
  Globe,
  Info,
  Moon,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import type { BrowserSettings } from '@/types/browser';
import { AffectButton } from '@/components/ui/affect-button';
import { MOTION_TRANSITIONS } from '@/lib/easing';
import { cn } from '@/lib/utils';

interface SettingsViewProps {
  open: boolean;
  settings: BrowserSettings;
  blockedAdsCount: number;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  open,
  settings,
  blockedAdsCount,
  onClose,
  onUpdateSettings,
}) => {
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
          <div className="px-4 py-3 bg-[#1E2229] border-b border-[#2A2F3A] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#F3F4F6]">الإعدادات</h2>
            <AffectButton size="icon" variant="toolbar" onClick={onClose}>
              <X className="h-5 w-5" />
            </AffectButton>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5 max-w-lg mx-auto w-full pb-12">
            {/* Turbo Multi-Threaded Download Engine */}
            <section className="space-y-2.5">
              <SectionHeader
                icon={<Download className="h-4 w-4 text-[#F59E0B]" />}
                title="محرك التنزيل السريع (Turbo Engine)"
              />
              <div className="rounded-xl bg-[#1E2229] border border-[#2A2F3A] divide-y divide-[#2A2F3A]">
                {/* Thread Count */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-[#9CA3AF]" />
                      <span className="text-sm text-[#F3F4F6]">المسارات المتوازية الافتراضية</span>
                    </div>
                    <span className="ltr-inline text-xs font-mono font-bold text-[#F59E0B]">
                      {settings.defaultThreads} Threads
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[8, 12, 16].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onUpdateSettings({ defaultThreads: n })}
                        className={cn(
                          'h-9 rounded-lg border text-xs font-mono font-semibold transition-colors',
                          settings.defaultThreads === n
                            ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                            : 'bg-[#121417] text-[#9CA3AF] border-[#2A2F3A]'
                        )}
                      >
                        {n} مسارات
                      </button>
                    ))}
                  </div>
                </div>

                {/* Speed Limiter */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Gauge className="h-4 w-4 text-[#9CA3AF]" />
                      <span className="text-sm text-[#F3F4F6]">محدد سرعة التنزيل</span>
                    </div>
                    <span className="ltr-inline text-xs font-mono text-[#F59E0B]">
                      {settings.speedLimitKbps === 0 ? 'Unlimited' : `${settings.speedLimitKbps} KB/s`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      [0, 'مفتوح'],
                      [512, '512K'],
                      [2048, '2MB/s'],
                      [5120, '5MB/s'],
                    ].map(([val, label]) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => onUpdateSettings({ speedLimitKbps: Number(val) })}
                        className={cn(
                          'h-8 rounded-lg border text-xs font-mono transition-colors',
                          settings.speedLimitKbps === val
                            ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                            : 'bg-[#121417] text-[#9CA3AF] border-[#2A2F3A]'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <ToggleRow
                  label="إعادة المحاولة التلقائية عند انقطاع الشبكة"
                  description="استئناف الأجزاء المتبقية تلقائياً فور عودة الاتصال"
                  checked={settings.autoRetryDownloads}
                  onChange={(v) => onUpdateSettings({ autoRetryDownloads: v })}
                />
                <ToggleRow
                  label="مراقبة الحافظة للروابط المباشرة"
                  description="عرض خيار تنزيل سريع عند نسخ رابط ملف"
                  checked={settings.clipboardMonitorEnabled}
                  onChange={(v) => onUpdateSettings({ clipboardMonitorEnabled: v })}
                />
              </div>
            </section>

            {/* Privacy & Ad-Block */}
            <section className="space-y-2.5">
              <SectionHeader
                icon={<Shield className="h-4 w-4 text-[#F59E0B]" />}
                title="الخصوصية ومانع الإعلانات"
              />
              <div className="rounded-xl bg-[#1E2229] border border-[#2A2F3A] divide-y divide-[#2A2F3A]">
                <ToggleRow
                  label="حظر الإعلانات وأدوات التتبع"
                  description={`تم حظر ${blockedAdsCount} طلب إعلاني وتتبع حتى الآن`}
                  checked={settings.adBlockEnabled}
                  onChange={(v) => onUpdateSettings({ adBlockEnabled: v })}
                />
              </div>
            </section>

            {/* Performance & Session Manager */}
            <section className="space-y-2.5">
              <SectionHeader
                icon={<Moon className="h-4 w-4 text-[#38BDF8]" />}
                title="الأداء وإدارة الجلسة"
              />
              <div className="rounded-xl bg-[#1E2229] border border-[#2A2F3A] divide-y divide-[#2A2F3A]">
                <ToggleRow
                  label="تنويم التبويبات غير النشطة (Tab Sleeping)"
                  description="تعليق التبويبات الخلفية تلقائياً لتقليل استهلاك الذاكرة"
                  checked={settings.tabSleepingEnabled}
                  onChange={(v) => onUpdateSettings({ tabSleepingEnabled: v })}
                />

                {settings.tabSleepingEnabled && (
                  <div className="p-3.5 space-y-2">
                    <span className="text-xs text-[#9CA3AF] block">
                      مهلة تنويم التبويبات الخلفية
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 5, 15, 30].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => onUpdateSettings({ tabSleepMinutes: mins })}
                          className={cn(
                            'h-8 rounded-lg border text-xs font-medium transition-colors',
                            settings.tabSleepMinutes === mins
                              ? 'bg-[#2B2417] text-[#F59E0B] border-[#F59E0B]'
                              : 'bg-[#121417] text-[#9CA3AF] border-[#2A2F3A]'
                          )}
                        >
                          {mins} د
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <ToggleRow
                  label="استعادة الجلسة تلقائياً عند التشغيل"
                  description="الاحتفاظ بآخر التبويبات المفتوحة وقائمة التنزيلات"
                  checked={settings.restoreSessionOnLaunch}
                  onChange={(v) => onUpdateSettings({ restoreSessionOnLaunch: v })}
                />
              </div>
            </section>

            {/* Search Engine */}
            <section className="space-y-2.5">
              <SectionHeader
                icon={<Globe className="h-4 w-4 text-[#F59E0B]" />}
                title="محرك البحث الافتراضي"
              />
              <div className="rounded-xl bg-[#1E2229] border border-[#2A2F3A] p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-[#9CA3AF]" />
                  <span className="text-sm text-[#F3F4F6]">Google فلسطين</span>
                </div>
                <span className="ltr-inline text-xs font-mono px-2.5 py-1 rounded-lg bg-[#121417] border border-[#F59E0B]/40 text-[#F59E0B]">
                  {settings.searchEngineLabel}
                </span>
              </div>
            </section>

            {/* App Info */}
            <section className="space-y-2.5">
              <SectionHeader
                icon={<Info className="h-4 w-4 text-[#9CA3AF]" />}
                title="حول التطبيق"
              />
              <div className="rounded-xl bg-[#1E2229] border border-[#2A2F3A] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA3AF]">اسم التطبيق</span>
                  <span className="ltr-inline font-mono font-semibold text-[#F3F4F6]">
                    Super Broswer
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA3AF]">معرف الحزمة</span>
                  <span className="ltr-inline font-mono text-[#9CA3AF]">
                    com.aliredwan.superbroswer
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9CA3AF]">مسار الحفظ</span>
                  <span className="ltr-inline font-mono text-[#9CA3AF]">
                    Downloads/SuperBroswer
                  </span>
                </div>
              </div>
            </section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({
  icon,
  title,
}) => (
  <div className="flex items-center gap-2 px-1">
    {icon}
    <h3 className="text-xs font-bold text-[#9CA3AF]">{title}</h3>
  </div>
);

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  onChange,
}) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full p-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#252A34]/40 transition-colors"
  >
    <div className="min-w-0">
      <p className="text-sm text-[#F3F4F6]">{label}</p>
      {description && (
        <p className="text-[11px] text-[#9CA3AF] mt-0.5">{description}</p>
      )}
    </div>
    <span
      dir="ltr"
      className={cn(
        'shrink-0 h-6 w-11 rounded-full p-0.5 border transition-colors flex items-center',
        checked
          ? 'bg-[#F59E0B] border-[#F59E0B] justify-end'
          : 'bg-[#121417] border-[#2A2F3A] justify-start'
      )}
    >
      <span
        className={cn(
          'h-4 w-4 rounded-full transition-colors',
          checked ? 'bg-[#121417]' : 'bg-[#6B7280]'
        )}
      />
    </span>
  </button>
);
