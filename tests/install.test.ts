import { describe, expect, it } from 'vitest';
import { guideFor } from '../src/web/install';

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';

describe('install steps match the browser', () => {
  it.each([
    ['Safari on iPhone', `${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 5, 'ios-safari'],
    ['Safari on iPad (says it is a Mac)', MAC, 5, 'ios-safari'],
    ['Safari on a Mac', MAC, 0, 'mac-safari'],
    ['Chrome on iPhone', `${IPHONE} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`, 5, 'ios-browser'],
    ['Edge on iPhone', `${IPHONE} Version/18.0 EdgiOS/140.0.0.0 Mobile/15E148 Safari/604.1`, 5, 'ios-browser'],
    ['inside Instagram on iPhone', `${IPHONE} Mobile/15E148 Instagram 380.0.0.0`, 5, 'ios-in-app'],
    ['Edge on Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0', 0, 'chromium-desktop'],
    ['Chrome on a touch-screen Windows laptop', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', 10, 'chromium-desktop'],
    ['Firefox on Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0', 0, 'firefox-windows'],
    ['Firefox on Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0', 0, 'unsupported'],
    ['Chrome on Android', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', 5, 'chromium-android'],
  ])('%s', (_name, ua, touch, guide) => {
    expect(guideFor(ua, touch)).toBe(guide);
  });
});
