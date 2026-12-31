import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): { value: number; unit: string } {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return { value: 0, unit: 'KB' };
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return {
    value: Number(val.toFixed(idx >= 2 ? 2 : 1)),
    unit: units[idx],
  };
}

export function formatSpeed(bytesPerSec: number): { value: number; unit: string } {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) {
    return { value: 0, unit: 'MB/s' };
  }
  if (bytesPerSec >= 1024 * 1024) {
    return {
      value: Number((bytesPerSec / (1024 * 1024)).toFixed(2)),
      unit: 'MB/s',
    };
  }
  return {
    value: Number((bytesPerSec / 1024).toFixed(1)),
    unit: 'KB/s',
  };
}

export function extractHost(url: string): string {
  if (!url || url === 'about:newtab') return 'google.ps';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function normalizeInputToUrl(raw: string, searchEngineBase = 'https://www.google.ps/search?q='): string {
  const input = raw.trim();
  if (!input) return 'about:newtab';
  if (input === 'about:newtab') return 'about:newtab';

  // Explicit protocol
  if (/^https?:\/\//i.test(input)) {
    return input;
  }

  // Looks like domain or IP (e.g. google.ps, github.com/user, localhost:3000)
  const hasSpaces = /\s/.test(input);
  const looksLikeDomain =
    !hasSpaces &&
    (/^localhost(:\d+)?(\/.*)?$/i.test(input) ||
      /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(input) ||
      /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/.*)?$/.test(input));

  if (looksLikeDomain) {
    return `https://${input}`;
  }

  return `${searchEngineBase}${encodeURIComponent(input)}`;
}

export function extractFileNameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const segments = u.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && last.includes('.')) {
      return decodeURIComponent(last);
    }
    return `${u.hostname.replace(/^www\./, '')}-download.bin`;
  } catch {
    return 'download-file.bin';
  }
}

export function isLikelyDownloadUrl(text: string): boolean {
  const trimmed = text.trim();
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return false;
  return true;
}
