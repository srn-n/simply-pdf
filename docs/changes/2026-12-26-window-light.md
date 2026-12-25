# 2026-12-26: window light, frosted cards and one sun

The owner likes the themes and colours and asked for richer, glossier effects on them, based on research into well-known sites and his own studio site, discussed with Perplexity and ChatGPT. Website and app. **No colour changed.**

## What changed

- **Each theme's sun shines through something different:** Paper a window, Smokey Lavender a sheer curtain, Midnight Slate blinds, Burgundy Rose an arched window, Warm Mocha a glass, Forest & Olive olive leaves. Same place, slant, size and strength in all six, so they read as one product.
- **Cards are frosted panes.** The light shows through them softly and stays put while they scroll across it. No blur is used.
- **Everything obeys one sun** (top right): edges are lit along the top and right, shadows fall down and to the left.
- **Main buttons** have the same lit edge, and one soft shine crosses them when you let go. None when Motion is Still.
- **The glass in the bottom right corner** has a short, faint rainbow edge, like the capsules on the studio site. The arc in the top right corner is gone: it looked like a scratch across the new light.

The patterns are small still pictures (18 to 43 KB, only the current theme's is loaded). `npm run light` redraws them from `scripts/make-light.mjs`.

## Where the ideas came from

| Source | Seen | Taken |
|---|---|---|
| simplymadestudio.net | Thin rainbow film on the capsules, soft light on dark surfaces | The rainbow glass edge |
| Raycast (page styles inspected) | Buttons built from a contact shadow plus a lit inner edge | Lit edges, short contact shadow |
| Linear (page styles inspected) | Hairline edges, layered soft shadows, one still grain layer | Hairlines and layered shadows |
| Apple (iOS page) | A rainbow edge on one small element only | Use it once, small |
| Perplexity | Advised hairlines that face the light, layered shadows and a shine on press. Warned off refraction, moving gradients and moving grain | All of that. Its dot grid was not taken: too much for a clean page |
| ChatGPT | Six different materials would look like six products; everything should obey one light; no pointer-following cards; no convex buttons; keep Mocha broad, the arch faint, the rainbow short | All of that. Not taken: dropping the button shine, because its reason was about convex shapes |

## Checks

- `npm run check`: 129 tests.
- Text contrast measured on the finished pages, phone and desktop. Main text is 5:1 or better at its very worst spot in five themes; Forest & Olive is 3.9:1 at the brightest spot beside the light and 5.8:1 typically.
- Scrolling the home page on a phone-sized screen: no slow frames, the same as before (in a desktop browser, not on a phone).
- Looked at every theme on the website and in the app build: home, Merge with a file, Settings.
- Not checked: a real phone.

Also in this change: Gradle is back to 8.14.3 (see the failed build of 795bd09).
