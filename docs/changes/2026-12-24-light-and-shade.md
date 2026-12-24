# 2026-12-24: light, shade and glass on every theme

The owner liked the new themes but found them plain. He asked for shading on all of them, a greyer white for Paper, and a glossy, sunlit, glassy effect at the right-hand corners, while staying clean and minimal. Website and app.

- **One light source.** A low sun outside the top right corner, with shade falling away to the bottom left. Each theme has its own sun and shade colour (`--sun`, `--shade`).
- **Glass at the right-hand corners.** Two large round panes, top and bottom, catching the light on their edges (`--rim`).
- **Cards catch the same light:** a soft shine in the top right corner, a bright top edge, a little shade at the bottom left (`.gloss`, `--gloss`).
- **The opening animation** has the same light.
- **Paper is now grey-white:** page `#ebecee` (was cream `#f2efe8`), near-white cards, cooler greys.
- **The other five keep the owner's exact page colours** (launch screen, status bar, theme picker). The light and shade are painted over them.

## Found on the way

The background layer had been invisible: `<body>` had a solid background that covered it. The three drifting colour shapes in it were never seen but still cost the phone work. They're gone, and `<body>` no longer has a background. A test guards this.

Everything is a plain gradient, painted once and still: no blur, no blending, no animation.

## Checks

- All unit tests pass (128).
- Text contrast measured on the finished, lit pages of all six themes, phone and desktop. Main text is 4.0:1 or better at its very worst spot (the glow's brightest point on Forest & Olive) and 5.8:1 or better on a typical spot.
- Looked at every theme on the website and in the app build: opening, home, Merge, Settings.
