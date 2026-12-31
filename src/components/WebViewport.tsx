import React from 'react';
import { Capacitor } from '@capacitor/core';
import { ExternalLink, Download, Globe, ShieldCheck, ArrowRight } from 'lucide-react';
import type { BrowserTab } from '@/types/browser';
import { AffectButton } from '@/components/ui/affect-button';
import { FlatStatusCard } from '@/components/ui/magic-ui';
import { extractHost } from '@/lib/utils';

interface WebViewportProps {
  tab: BrowserTab;
  adBlockEnabled: boolean;
  onGoBack: () => void;
  onDownloadUrl: (url: string) => void;
}

/**
 * On Android (Capacitor native), the NativeBrowserPlugin positions a genuine Android WebView
 * directly over this viewport area (with exact omnibox insets and automatic visibility toggling
 * when React overlays open).
 * On desktop/web preview, renders an embedded preview with graceful fallback for X-Frame-Options sites.
 */
export const WebViewport: React.FC<WebViewportProps> = ({
  tab,
  adBlockEnabled,
  onGoBack,
  onDownloadUrl,
}) => {
  const isNative = Capacitor.isNativePlatform();
  const host = extractHost(tab.url);

  if (isNative) {
    return (
      <div className="h-full w-full bg-[#121417] flex items-center justify-center">
        {tab.isLoading && (
          <div className="flex flex-col items-center gap-2 text-center px-6">
            <div className="h-8 w-8 rounded-full border-2 border-[#2A2F3A] border-t-[#F59E0B] animate-spin" />
            <p className="ltr-text text-xs font-mono text-[#9CA3AF] truncate max-w-[260px]">
              {host}
            </p>
          </div>
        )}
      </div>
    );
  }

  // Web preview mode (outside Android APK)
  return (
    <div className="h-full w-full flex flex-col bg-[#121417]">
      <div className="px-3 py-2 bg-[#1E2229] border-b border-[#2A2F3A] flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
          <span className="ltr-text font-mono text-[#9CA3AF] truncate">{tab.url}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <AffectButton size="sm" variant="surface" onClick={() => onDownloadUrl(tab.url)}>
            <Download className="h-3 w-3 text-[#F59E0B]" />
            <span>تنزيل</span>
          </AffectButton>
          <a
            href={tab.url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-2.5 rounded-lg bg-[#121417] border border-[#2A2F3A] text-[#F3F4F6] hover:border-[#F59E0B] inline-flex items-center gap-1 text-xs"
          >
            <ExternalLink className="h-3 w-3" />
            <span>خارجي</span>
          </a>
        </div>
      </div>

      <div className="flex-1 relative">
        <iframe
          key={tab.url}
          src={tab.url}
          title={tab.title}
          className="w-full h-full border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />

        {/* Subtle bottom helper for sites blocking iframe embedding in web preview */}
        <div className="absolute bottom-4 inset-x-4 pointer-events-none flex justify-center">
          <FlatStatusCard className="pointer-events-auto px-3 py-2 flex items-center gap-3 text-xs">
            <ShieldCheck className="h-4 w-4 text-[#F59E0B] shrink-0" />
            <span className="text-[#9CA3AF]">
              وضع معاينة الويب — داخل APK يعمل محرك Android WebView الأصلي
              {adBlockEnabled ? ' مع مانع الإعلانات' : ''}
            </span>
            <AffectButton size="sm" variant="toolbar" onClick={onGoBack}>
              <ArrowRight className="h-3.5 w-3.5" />
            </AffectButton>
          </FlatStatusCard>
        </div>
      </div>
    </div>
  );
};
