# Simply PDF: project notes

Short, long-lived notes. `AGENTS.md` (local only) is the full, authoritative hand-off. Keep this file in step with it.

## At a glance

- **What:** 13 PDF tools that run entirely on the device. One codebase with two editions: the **website** (primary; offline PWA on Vercel) and the **Android app** (the same web code in a Capacitor shell, on Google Play).
- **Who:** Simply Made Studio (Sydney). The owner, Samiur, commits and pushes himself.
- **Where:**
  - Repo folder: `C:\Working Projects\SimplyPDFWeb` (GitHub: `srn-n/simply-pdf`, private).
  - Release outputs, not a repo: `C:\Working Projects\SimplyPDFApp` (signed AAB/APK, store listing assets, upload notes, and the upload key in `.signing\`).
  - Hosting: Vercel deploys `main`. Live URL: https://simply-pdf-iota.vercel.app (Vercel project `simply-pdf`).
  - Google Play package: `net.simplymadestudio.simplypdf`.

## Promises (hard rules)

No accounts, no ads, no tracking, no guesswork:
- No analytics of any kind, Vercel's included.
- Nothing is loaded from other servers.
- Files are never uploaded.
- Website: the CSP allows `'self'` only. App: no INTERNET permission.

## Versions

| Version | Date | Summary |
|---|---|---|
| 1.0.0 | 2026-11-14 | First web release: offline PWA, strict CSP and headers, 13 tools |
| 1.0.0 (app) | 2026-11-26 | Android app (versionCode 1), now built from this repo; launch screen and status bar in the app theme |

## Notes

- 2026-11-23: `AGENTS.md` is local-only (git-ignored). It's the owner's choice, from a Notion task.
- 2026-11-26: the web and Android projects were merged into this one repo, web first. The app's screens, animations and behaviour are unchanged. See `docs/changes/2026-11-26-web-and-app-in-one-repo.md`.
- The only workflow (`android.yml`) runs on pushes to main that touch the app or web code, on a `v*` tag, or by hand; docs-only pushes skip it. The repo is public, so it doesn't use up Actions minutes. The website is built by Vercel, not Actions.
- 2026-12-12: the flow for the app is web code first, then the workflow builds the app. After the owner pushes, **Android build** runs by itself; the agent checks the artifact and puts the APK/AAB in `SimplyPDFApp\release\<date>\`. The owner signs the AAB.
- 2026-12-24: the app's launch was rebuilt so nothing blank shows and the opening doesn't stutter, and the website got an Install button (PWA). See `docs/changes/2026-12-24-launch-and-web-install.md`.
- The test APK is the `phoneTest` build: the release build, signed with a throwaway key that is new on every workflow run. Remove the previous test app from the phone before installing the next one.
- 2026-12-24: the themes are now Paper, Smokey Lavender, Midnight Slate, Burgundy Rose, Warm Mocha and Forest & Olive. The five new page colours are the owner's exact values. See `docs/changes/2026-12-24-new-themes.md`.
- 2026-12-24: every theme has light from the top right, shade to the bottom left and glass at the right-hand corners; Paper is now grey-white `#ebecee`. See `docs/changes/2026-12-24-light-and-shade.md`.
- 2026-12-26: each theme has its own window light (`src/light/*.webp`, drawn by `npm run light`), cards are frosted, and every edge and shadow follows one sun at the top right. See `docs/changes/2026-12-26-window-light.md`.
- 2026-12-26: every tool was used and checked. The signature pad has a pen pointer, Organize's buttons no longer slide under the next card, and 18 smaller bugs were fixed. See `docs/changes/2026-12-26-tool-check.md`.

## Open items

- Add the web paragraph to the studio privacy policy. The draft is in `docs/releases/1.0.0.md`.
- Ideas: a wider desktop layout; "Open with" file handling for the installed desktop app; page-number "distance from edge" option (waits for the owner's OK).
