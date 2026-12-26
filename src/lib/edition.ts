/**
 * Which build this is. `npm run build:android` runs Vite in mode "android",
 * and Vite replaces import.meta.env.MODE at build time, so anything behind
 * WEB_BUILD is removed from the Android app completely: the app keeps its
 * exact look and wording until the owner decides to change it.
 */
export const WEB_BUILD: boolean = import.meta.env.MODE !== 'android';

/** "Click" with a mouse or trackpad on the website, "Tap" on touch screens and in the app. */
export function tapWord(): 'Click' | 'Tap' {
  if (!WEB_BUILD || typeof window === 'undefined' || !window.matchMedia) return 'Tap';
  return window.matchMedia('(pointer: fine)').matches ? 'Click' : 'Tap';
}

/**
 * The phone keyboard for page ranges like "1-3, 5". The iPhone's number pad has
 * no comma or dash, so people there get the full keyboard.
 */
export function rangeKeyboard(): 'numeric' | 'text' {
  if (!WEB_BUILD || typeof navigator === 'undefined') return 'numeric';
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'text' : 'numeric';
}
