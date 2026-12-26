# 2026-12-26: a pen for signing, and a check of every tool

The owner found that the mouse pointer disappears over the signature drawing area, so there was no telling where a line would start. He asked for a fix, and for every tool to be used and checked for other bugs. Website and app.

## The pointer

The website hides the system pointer and draws its own dot. Drawing areas were meant to keep the system pointer, but a canvas has no pointer of its own, so it took over "none" from the page around it. Nothing showed at all.

- The drawing area now shows a **pen**, with its nib in the ink colour you picked. The line starts and ends exactly at the nib.
- On the website the signing line is clearer and starts with an **×**, like a paper form, with a short hint for mouse users.
- `styles.css` gives every canvas and touch area a pointer by default, so this can't happen again somewhere else.

## Other bugs found and fixed

| Tool | What was wrong | Now |
|---|---|---|
| Organize pages | On a computer, Rotate and Delete slid under the next card and couldn't be clicked. On a phone, Delete stuck out of its card | Four equal buttons under the page number, always inside the card |
| Sign PDF | A typed signature disappeared after saving and going back | The document is kept as you left it |
| Sign PDF | Changing between Draw, Type and Upload wiped the signature, while the page still said "signed" | Each keeps its own |
| Sign PDF | A big signature, or one on a sideways page, ran off the page in the preview | Kept on the page, exactly as it will be saved (`fitBox`) |
| Sign PDF | A photo of a signature in uneven light kept a grey box around it | Paper is judged against the paper around it (`src/lib/ink.ts`) |
| Sign PDF | A photo that couldn't be opened, or had no ink, did nothing and said nothing | It says what is wrong |
| Sign PDF | A resting palm or second finger added stray lines, and the right mouse button drew | One finger, pen or left button draws. A pen takes over from a palm |
| Split, Page numbers | The number boxes couldn't be cleared and retyped | They can (`NumberInput`) |
| Split | Two pages started as "1-1, 2-2" | "1, 2" |
| Watermark | The tiled preview didn't match the saved file | Same places in both (`tilePoints`) |
| Metadata | Saving lost the commas between keywords | Kept |
| Metadata | A locked file was a dead end | "Choose another file" |
| Home | Opening a PDF and photos together dropped the photos silently | It says so |
| Compress | A tiny saving said "0% smaller" | "Less than 1% smaller" |
| Merge, Images to PDF | "Merge 1 files", "1 images" | Right words |
| Images to PDF | Couldn't be reordered with the keyboard | Arrow keys, as in Merge |
| Preview | The title touched the top of the window | Normal spacing |
| File boxes | No sign of keyboard focus | An outline |
| iPhone (website) | The number pad for page ranges has no comma or dash, and tapping a small text box zooms the page | Full keyboard, no zoom |

## In the app

The app gets the same fixes. The one change to how it looks is the row of buttons in Organize pages, which now sits under the page number. The ×, the clearer line and the mouse hint are website only.

## Checks

- `npm run check`: 140 tests, 11 of them new (`tests/everyday-bugs.test.ts`).
- Every tool used in Chromium with real clicks, drags and typing, on a computer-sized and a phone-sized screen (touch), and the app's version of the screens by touch. Test files included rotated, sideways, cropped, scanned, locked, damaged and empty PDFs, and JPG, PNG, WebP, GIF, HEIC and sideways photos.
- Files saved from every tool opened again and checked for the right pages, the right way up, and a valid PDF.
- Every button checked to be reachable at 390, 768, 1024, 1180, 1360 and 1920 px wide.
- Not checked: a real phone, and an iPhone or Safari at all. The two iPhone fixes follow Apple's known behaviour.

## Left as they are

- PDFs locked against editing can't be changed; the tools say so.
- Text to PDF and Watermark can't write Bangla, other non-Latin scripts or emoji: the built-in PDF fonts don't have them. The tools say how many characters were replaced.
