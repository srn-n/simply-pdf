/**
 * The moment the launch animation may start: when the person can see it.
 *
 * Android keeps its launch screen (the app icon) up while the WebView starts.
 * Playing the animation behind it wasted the opening and ran it while the
 * phone was at its busiest. So: draw the first frame, wait for the fonts it
 * uses, let Android swap its launch screen for the page, and only then play.
 * Every step has a time limit, so a slow or odd phone still gets in.
 */
import { signalFirstFrame } from './native-theme';

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The launch text must not change font halfway through its animation. */
async function fontsReady() {
  if (!document.fonts?.load) return;
  await Promise.all([
    document.fonts.load('650 28px "Hanken Grotesk Variable"', 'Simply PDF'),
    document.fonts.load('400 11px "Martian Mono"', 'Simply'),
    document.fonts.load('500 15px "Martian Mono"', 'DONE'),
  ]).catch(() => {});
}

let shown: Promise<void> | null = null;

/** Resolves once the app's first frame is on screen. Safe to call many times. */
export function launchShown(): Promise<void> {
  shown ??= (async () => {
    // Timers, not requestAnimationFrame: a covered WebView may draw no frames.
    await Promise.race([fontsReady(), wait(500)]);
    await Promise.race([signalFirstFrame(), wait(1500)]);
  })();
  return shown;
}
