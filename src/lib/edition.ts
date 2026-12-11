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
