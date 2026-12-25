/**
 * Draws the light patterns in src/light/*.webp: the same low sun shining
 * through something different in each theme. Run with `npm run light`
 * (needs playwright, like make-icons.mjs). The app only ever shows the
 * finished pictures, so there is no blur or drawing left for a phone to do.
 *
 * Every pattern follows the same rules, so the six read as one product:
 *   - the sun is outside the top right corner;
 *   - light falls along the same slant, towards the bottom left;
 *   - edges are crisp near the sun and soften with distance, like real light;
 *   - the same size, strength and fade, gone before it reaches the far corner.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'src/light');

/** light and shade colours, and how strong each may get (0 to 1). */
const THEMES = {
  paper: { light: [255, 252, 244], shade: [72, 84, 110], up: 0.85, down: 0.15 },
  lavender: { light: [226, 200, 255], shade: [16, 10, 30], up: 0.3, down: 0.26 },
  midnight: { light: [190, 216, 255], shade: [8, 14, 32], up: 0.24, down: 0.28 },
  burgundy: { light: [255, 184, 172], shade: [20, 3, 11], up: 0.19, down: 0.26 },
  mocha: { light: [255, 218, 172], shade: [30, 14, 8], up: 0.2, down: 0.24 },
  olive: { light: [250, 246, 186], shade: [22, 34, 14], up: 0.09, down: 0.36 },
};

/** Runs in the page. Returns a webp data URL. */
function draw([name, tone]) {
  const S = 720;
  const make = () => Object.assign(document.createElement('canvas'), { width: S, height: S });
  const c = make();
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.fillStyle = g.strokeStyle = '#fff';

  // Window space: u runs across the window, v down it. One slant for all six.
  g.save();
  g.transform(0.86, 0.3, -0.62, 1.02, 392, -70);
  const roundRect = (x, y, w, h, r) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };

  if (name === 'paper') {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) roundRect(i * 138, j * 152, 122, 136, 3);
  }
  if (name === 'midnight') {
    for (let j = 0; j < 22; j++) g.fillRect(-20, j * 35, 450, 19);
    // the two cords
    g.fillStyle = '#000';
    g.fillRect(92, 0, 7, 800);
    g.fillRect(312, 0, 7, 800);
  }
  if (name === 'burgundy') {
    // an arched window: a fan of panes over two tall columns
    const cx = 200, cy = 232, R = 222;
    for (let k = 0; k < 5; k++) {
      const a = Math.PI + (Math.PI / 5) * k + 0.035, b = Math.PI + (Math.PI / 5) * (k + 1) - 0.035;
      g.beginPath();
      g.arc(cx, cy, R, a, b);
      g.arc(cx, cy, 74, b, a, true);
      g.fill();
    }
    g.beginPath();
    g.arc(cx, cy, 60, Math.PI, 0);
    g.fill();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) roundRect(cx - R + i * 150, cy + 14 + j * 150, 136, 136, 2);
  }
  if (name === 'lavender') {
    // a sheer curtain: broad soft folds of uneven width that sway as they fall
    let u = -20;
    [70, 44, 92, 52, 78, 46, 88].forEach((fw, i) => {
      const sway = 20 * Math.sin(i * 1.7);
      const top = 0.72 + 0.28 * Math.sin(i * 2.3 + 1);
      const grad = g.createLinearGradient(u, 0, u + fw, 0);
      grad.addColorStop(0, 'rgb(255 255 255 / 0.1)');
      grad.addColorStop(0.42, `rgb(255 255 255 / ${top})`);
      grad.addColorStop(0.62, `rgb(255 255 255 / ${top})`);
      grad.addColorStop(1, 'rgb(255 255 255 / 0.1)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(u, -40);
      g.bezierCurveTo(u + sway, 240, u - sway, 480, u + sway * 0.6, 820);
      g.lineTo(u + fw + sway * 0.6, 820);
      g.bezierCurveTo(u + fw - sway, 480, u + fw + sway, 240, u + fw, -40);
      g.fill();
      u += fw;
    });
  }
  if (name === 'olive') {
    // sun through an olive tree: the page is lit, the leaves are the shade
    g.fillRect(-900, -600, 2400, 2400);
    g.fillStyle = g.strokeStyle = '#000';
    const leaf = (x, y, ang, len) => {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(len * 0.3, -len * 0.17, len * 0.72, -len * 0.14, len, 0);
      g.bezierCurveTo(len * 0.72, len * 0.14, len * 0.3, len * 0.17, 0, 0);
      g.fill();
      g.restore();
    };
    const branch = (x, y, ang, n, len, bend) => {
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 0; i < n; i++) {
        const nx = x + Math.cos(ang) * 56, ny = y + Math.sin(ang) * 56;
        g.lineTo(nx, ny);
        leaf(nx, ny, ang + 0.72 + 0.12 * Math.sin(i * 2), len * (1 - i / (n * 1.9)));
        leaf(nx, ny, ang - 0.66 + 0.1 * Math.cos(i * 3), len * (1 - i / (n * 1.9)));
        x = nx;
        y = ny;
        ang += bend;
      }
      g.stroke();
      leaf(x, y, ang, len * 0.7);
    };
    branch(500, 60, 2.5, 7, 128, 0.045);
    branch(150, -40, 1.45, 6, 118, 0.07);
    branch(560, 380, 2.75, 6, 120, -0.06);
  }
  g.restore();

  if (name === 'mocha') {
    // sun through a glass on the table: one broad pool of gathered light with a
    // brighter crescent, never thin wavy lines (those read as water)
    const img = g.getImageData(0, 0, S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      // along (a) and across (b) the slant, from the sun's corner
      const dx = (S - x) / S, dy = y / S;
      const a = dx * 0.55 + dy * 0.84, b = dx * 0.84 - dy * 0.55;
      const bend = 0.05 * Math.sin(a * 5 + 0.4);
      const r = Math.hypot((b - 0.12 + bend) * 1.5, (a - 0.36) * 0.86);
      const pool = 0.62 * Math.exp(-((r / 0.27) ** 4));
      const side = 0.5 + 0.5 * Math.cos(Math.atan2(b - 0.12, a - 0.36) - 0.5);
      const crescent = Math.exp(-(((r - 0.3) / 0.055) ** 2)) * (0.25 + 0.75 * side);
      const core = 0.5 * Math.exp(-((Math.hypot((b - 0.1 + bend) * 2.6, (a - 0.44) * 1.1) / 0.17) ** 2));
      const v = Math.min(1, pool + crescent + core + 0.18);
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v * 255;
    }
    g.putImageData(img, 0, 0);
  }

  // Penumbra: three softnesses, blended by distance from the sun.
  const soft = [4, 11, 26].map((px) => {
    const k = make();
    const h = k.getContext('2d', { willReadFrequently: true });
    h.filter = `blur(${px}px)`;
    h.drawImage(c, 0, 0);
    return h.getImageData(0, 0, S, S).data;
  });
  const o = make();
  const h = o.getContext('2d');
  const img = h.createImageData(S, S);
  const step = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const d = Math.hypot((S - x) / S, (y / S) * 0.92);
    const t = Math.min(1.999, d * 2.1);
    const lum = (t < 1 ? soft[0][i] * (1 - t) + soft[1][i] * t : soft[1][i] * (2 - t) + soft[2][i] * (t - 1)) / 255;
    // gone before the far corner, and before the picture's own edges
    const fade = (1 - step(0.42, 1.0, d)) * step(0, 0.16, x / S) * step(0, 0.2, 1 - y / S);
    const v = (lum * 2 - 1) * fade;
    const col = v > 0 ? tone.light : tone.shade;
    img.data[i] = col[0];
    img.data[i + 1] = col[1];
    img.data[i + 2] = col[2];
    img.data[i + 3] = Math.round((v > 0 ? v * tone.up : -v * tone.down) * 255);
  }
  h.putImageData(img, 0, 0);
  // Everything in it is soft, so half the pixels look the same on a phone.
  const small = Object.assign(document.createElement('canvas'), { width: 420, height: 420 });
  const q = small.getContext('2d');
  q.imageSmoothingQuality = 'high';
  q.drawImage(o, 0, 0, 420, 420);
  return small.toDataURL('image/webp', 0.6);
}

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, tone] of Object.entries(THEMES)) {
  const url = await page.evaluate(draw, [name, tone]);
  const buf = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(resolve(out, `${name}.webp`), buf);
  console.log(`wrote src/light/${name}.webp ${(buf.length / 1024).toFixed(1)} KB`);
}
await browser.close();
