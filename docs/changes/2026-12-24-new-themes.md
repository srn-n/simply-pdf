# 2026-12-24: five new themes

The owner asked to keep Paper, remove the other five themes and add these. Website and app.

| Theme | Page colour | id |
|---|---|---|
| Paper | `#ebecee` (was `#f2efe8`, changed the same day: see `2026-12-24-light-and-shade.md`) | `paper` |
| Smokey Lavender | `#352e46` | `lavender` |
| Midnight Slate | `#303d59` | `midnight` |
| Burgundy Rose | `#421b29` | `burgundy` |
| Warm Mocha | `#60433d` | `mocha` |
| Forest & Olive | `#65745a` | `olive` |

Removed: Legal Pad (and its red margin line), Tracing Paper, Carbon, Darkroom, Slate.

- **The page colours are the owner's exact values.** Card, text, line and accent colours were made to go with each one.
- **Forest & Olive is the lightest of the five**, so its cards are darker than the page and its text is almost white.
- **"Match device"** uses Paper on light devices and Midnight Slate on dark ones (it was Carbon).
- **Saved themes that no longer exist** open as the closest new one: Legal Pad and Tracing Paper as Paper, Carbon as Midnight Slate, Darkroom as Burgundy Rose, Slate as Forest & Olive.
- **The Android launch screen, status bar and navigation bar** use the new colours too.
- **Error messages** at the bottom of the screen now use dark text on dark themes. White text couldn't be read on the light red.

## Checks

- `npm run check`: all tests pass (2 new: text contrast on every theme, and removed themes map the same way everywhere).
- Main and secondary text is at least 4.5:1 on the page, cards and sunk areas of every theme.
- Looked at every theme on the website (home, Merge) and in the app build (opening, home, Merge, Settings).
- The Android project builds with the new launch themes.
