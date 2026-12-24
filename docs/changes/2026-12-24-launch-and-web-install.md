# 2026-12-24: smooth launch in the app, and an Install button on the website

## 1. The app's launch (black screen, choppy opening)

What the owner saw: a black screen for one or two seconds after opening the app, then an opening animation that wasn't smooth.

| Cause | Fix |
|---|---|
| Android 13+ shows the launch icon only when the app is opened from the home screen. Opened any other way (the installer's Open button, a search), the launch screen was an empty sheet, near-black in a dark theme. | `values-v33/launch_theme.xml` sets `windowSplashScreenBehavior` to `icon_preferred`. |
| The launch screen was released by a 60 ms timer, not when the page was on screen. It also stopped the window drawing, so the WebView couldn't warm up. | `MainActivity` keeps the launch screen on top as a view while the WebView draws underneath. It goes only after the WebView confirms it can show the page (`postVisualStateCallback`), with a 220 ms fade. A copy of the launch screen sits below it for launches where Android shows none. |
| The animation started while still hidden, at the busiest moment. | It's drawn paused and starts when the launch screen begins to fade (`src/lib/launch.ts`). It also waits up to 0.5 s for its fonts. |
| Several launch animations ran on the main thread (`visibility`, `filter`, `letter-spacing`, a CSS counter, two movements on one sheet), so any loading work made them stutter. | Every launch animation now uses only `transform` and `opacity`. The counter updates 20 times a second. |
| The home screen's glass, drifting colour and loops ran behind the opening, and other screens loaded during it. | The app behind isn't drawn until 4 s in. Background loading waits until the opening ends. |
| The test APK was a debug build, which Android runs much slower than the Play Store version. | The workflow builds `phoneTest`: the release build, signed with the runner's test key. |

The opening keeps its look and its 5 seconds. Two blurs you could hardly see (the studio card leaving, the final zoom) are gone.

The website shares the same opening, so it gets the smoother version too.

## 2. Install the website as an app (website only)

- An **Install** button in the header and a short section at the foot of the home page (`src/web/InstallButton.tsx`, `src/web/install.ts`).
- Chrome, Edge and other Chromium browsers (Windows, Mac, Android): the button opens the browser's own install window.
- iPhone and iPad: Apple gives websites no install window, so the button shows the steps (Share, Add to Home Screen).
- Safari on a Mac and Firefox on Windows and Android get their own steps. Firefox on Mac and Linux can't install websites, so there's no button.
- The button is hidden inside the installed app.
- Service worker: the page copy saved for offline use is now made before the page reads it. Before, that save could fail.

## Checks

- `npm run check`: 125 tests (14 new).
- Main-thread work during the animation, on a CPU slowed 6 times: about 2,200 ms before, 1,200 ms after.
- Website in Chromium: no install errors from Chrome's own check, install window and steps, the button going away once installed, opening offline.
- The Android build has the same file list as before and none of the install code.
- The new launch code ran on a slow software emulator (Android 13) without an app crash. That emulator couldn't draw the page (its old WebView crashes with the previous APK too), so it doesn't show how the launch looks.
- Not checked yet: the launch on the owner's phone, and installing on a real iPhone.
