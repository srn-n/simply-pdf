# 2026-12-12: the website's pointer, sliding highlights, guidance text and smoother page changes (website only)

## What changed and why

The owner asked for a more engaging, modern pointer (taking ideas from the Simply Made Studio site, not copying it), hover effects that pop and bounce instead of just darkening, highlights that slide between items instead of jumping, grey guidance text where it isn't clear how to choose pages, and a test pass of the website.

- **The morphing pointer** (`src/web/WebCursor.tsx`):
  - With a mouse or trackpad, the pointer is a small ink dot with a glass halo that trails it and stretches in the direction of movement.
  - Over anything clickable, the halo snaps to that control and takes its shape. The control lifts and leans towards the pointer on a slightly loose spring, so it pops and settles with a small wobble. Large cards only lift.
  - Text fields, the signature pad and drag or resize handles keep the system pointer.
  - Off on touch screens, with Motion set to Still, or when the device asks for reduced motion.
  - The idea comes from Apple's iPad pointer, where the pointer becomes the highlight. The studio site uses a dot and a trailing ring instead, so the two feel related but different.
- **Sliding highlights:**
  - The header's dark pill (Tools, Recent, Privacy, Settings) slides and stretches between items, like the app's tab bar.
  - The tool list beside each tool (`src/web/ToolRail.tsx`) now stays in place when you switch tools, and its highlight slides between them.
  - The website's switches (JPG/PNG, Screen/Print/Sharp and the rest) slide their white thumb (`WebSegmented` in `ui.tsx`).
- **Guidance text** (website only):
  - PDF to images → Choose: explains the page format (1-3, 5, 8-), with an example placeholder.
  - Sign PDF: under the page arrows, says how to pick the page, then press Place on page N and drag the signature into place.
  - With a mouse, "Tap" reads "Click" in Split, Rotate and Page numbers.
- **Page changes:**
  - The website now loads all 13 tools and the Recent, Settings and Privacy pages in the background once the page is idle (`src/web/preload.tsx`).
  - Opening a tool or following a header link shows the page straight away, instead of a blank moment or a "Getting the tool ready…" card, and the footer no longer jumps up into the gap.
- **Headers:** `bluetooth` and `browsing-topics` are removed from the Permissions-Policy in `vercel.json`. Current Chrome no longer recognises them and printed a warning on every page; the site uses neither.
- **`src/lib/edition.ts`:** `WEB_BUILD` (false in the Android build, decided at build time) and `tapWord()`.

## How it was checked

- `npm run check`: 111 unit tests pass. `npm run build`: CSP check ok.
- **Every tool run end to end** in a local browser, at 1440 × 900 and at a 390 px phone size: 16 runs, all OK, no console errors. Each saved file was opened and checked: page counts, rotations, the chosen pages, text found.
- **Navigation:**
  - New pages open at the top, and Back restores the previous scroll exactly.
  - Header links and tool switches show the page with no blank frame.
- **Pointer:** on with a mouse, off on touch.
- **The Android build:** compared with the build from `0ace1c7`.
  - `index.html` and the file list are identical, and all 838 existing CSS rules are unchanged (42 website-only rules added).
  - The JS differs only in minified names, plus three no-op details: "Tap" is now returned by a function, PDF to images passes an empty hint and placeholder, and Sign has an always-false hint check.

## Files touched

- New: `src/lib/edition.ts`, `src/web/WebCursor.tsx`, `src/web/ToolRail.tsx`, `src/web/preload.tsx`.
- Changed:
  - `src/web/WebLayout.tsx`, `src/web/WebHome.tsx`, `src/pages/ToolPage.tsx`
  - `src/components/ui.tsx`
  - `src/tools/PdfToImagesTool.tsx`, `SignTool.tsx`, `SplitTool.tsx`, `OrganizeTool.tsx`, `PageNumbersTool.tsx`
  - `src/styles.css` (website-only section at the end), `vercel.json`

## Follow-up (same day): the pointer after choosing a file

The owner noticed that after choosing a file, the pointer's circle was still where he had clicked and then glided across to the mouse. While the file picker is open, the page gets no mouse movement.
- The circle now hides whenever the page loses the pointer: a file picker or other dialog opens, the window or tab loses focus, or the pointer leaves the window.
- On the next mouse movement it reappears exactly under the pointer, fading in, with no glide and no leftover stretch.
- Checked in a browser: hidden while the picker is open, then the first frame after moving lands at the new position.
- **Second fix:** the first version still glided on the owner's PC. After a dialog or a page change, Chrome sends a made-up pointer move at the last place it saw the pointer (where he clicked), with zero movement. That brought the circle back at the old spot, and the next real move then glided it across.
  - Made-up moves with no movement are now ignored while the circle is hidden.
  - A click with no move first also brings the circle back, under the pointer.
  - A sudden far jump after a pause in events makes the circle appear there instead of gliding.
  - Checked by replaying that exact sequence: hidden after the made-up move, then every frame after the real move is at the new position.

## Website, app or both?

Website only. The app looks and reads exactly as before. The guidance text and sliding switches could go to the app later, if the owner wants them there.
