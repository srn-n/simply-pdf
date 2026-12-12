# 2026-12-12: app builds go through GitHub Actions

## What changed and why

The owner decided that app builds should follow one flow: web code changes → he pushes → GitHub Actions (**Android build**, `.github/workflows/android.yml`) builds the app.

- The agent may now start the **Android build** workflow and download its artifact (`simply-pdf-android`: a test APK `SimplyPDF-<version>.apk`, an unsigned AAB `SimplyPDF-<version>-unsigned.aab` and `SHA256SUMS.txt`).
- The agent checks the files (checksums, package and version, no INTERNET permission, the app's page policy, no website files), puts them in `C:\Working Projects\SimplyPDFApp\release\<date>\`, and sends the APK for the owner's phone test. The owner signs the AAB.
- The workflow runs on every push to main that touches the app or the web code it's built from (`src/`, `public/`, `index.html`, package files, Vite/CSP/Capacitor config, `scripts/`, `android/`, the workflow), on a `v*` tag, or by hand. Docs-only pushes skip it. This matches Islam Everyday and Bouncy Calculator. The repo is public, so these runs don't use up Actions minutes.
- The first run failed in 33 seconds: `android/gradlew` was committed from Windows without its executable flag (`./gradlew: Permission denied`). The workflow now calls `bash ./gradlew`, as Islam Everyday does.
- Agents still never commit, push or tag.

`AGENTS.md` (§1 rule 1, §7) and `docs/PROJECT-NOTES.md` describe the flow.

## Website, app or both?

Process only: the workflow file and docs changed, no app or website code.
