/**
 * Installing the website as an app (a PWA): Windows, Mac, iPhone, iPad and
 * Android browsers. Website only; the Android build has none of this.
 *
 * Chrome, Edge and other Chromium browsers offer a real install window, which
 * the Install button opens. Safari and Firefox have no such thing for a page
 * to call, so there the button shows the few taps it takes.
 */
import { useSyncExternalStore } from 'react';

/** Chromium's install event (not in TypeScript's DOM types). */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type Guide =
  | 'ios-safari'
  | 'ios-browser'
  | 'ios-in-app'
  | 'mac-safari'
  | 'firefox-windows'
  | 'firefox-android'
  | 'chromium-desktop'
  | 'chromium-android'
  | 'unsupported';

/** Which instructions fit this browser. Pure, so it can be unit tested. */
export function guideFor(ua: string, touchPoints: number): Guide {
  // iPads say they are Macs, but no Mac has a touch screen.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if (ios) {
    if (/CriOS|EdgiOS|FxiOS|OPiOS|OPT\/|DuckDuckGo|Brave/.test(ua)) return 'ios-browser';
    // Pages opened inside Instagram, Facebook, Gmail and so on can't be installed.
    return /Version\/[\d.]+.*Safari\//.test(ua) && !/FBAN|FBAV|Instagram|Line\/|GSA\//.test(ua) ? 'ios-safari' : 'ios-in-app';
  }
  const android = /Android/.test(ua);
  if (/Firefox\//.test(ua)) return android ? 'firefox-android' : /Windows/.test(ua) ? 'firefox-windows' : 'unsupported';
  if (/Chrome\/|Chromium\//.test(ua)) return android ? 'chromium-android' : 'chromium-desktop';
  if (/Macintosh/.test(ua) && /Safari\//.test(ua)) return 'mac-safari';
  return 'unsupported';
}

let event: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

// Listen from the start: the browser offers this once, early.
if (import.meta.env.MODE !== 'android' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep the browser's own banner quiet; the Install button opens it instead.
    e.preventDefault();
    event = e as InstallEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    event = null;
    installed = true;
    changed();
  });
}

/** Running as the installed app already (its own window, or from the Home Screen). */
export function isInstalledApp(): boolean {
  return (
    window.matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

/** False inside the installed app, right after installing, and where the browser can't do it. */
function available(): boolean {
  if (installed || isInstalledApp()) return false;
  return event !== null || guideFor(navigator.userAgent, navigator.maxTouchPoints) !== 'unsupported';
}

export function useCanInstall(): boolean {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, available);
}

/** Opens the browser's install window. False if this browser has none, so show the steps. */
export async function openInstallWindow(): Promise<boolean> {
  const e = event;
  if (!e) return false;
  // Each event works once. If the person says no, the browser sends a new one later.
  event = null;
  try {
    await e.prompt();
    await e.userChoice;
    return true;
  } catch {
    return false;
  }
}
