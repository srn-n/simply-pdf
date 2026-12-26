/**
 * Bugs found by using every tool on 2026-12-26 (docs/changes/2026-12-26-tool-check.md).
 * Each test fails on the version before it.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { penCursor } from '../src/components/SignaturePad';
import { savedLabel } from '../src/lib/format';
import { clearPaper } from '../src/lib/ink';
import { readMetadata, tilePoints, writeMetadata } from '../src/lib/pdf/engine';
import { fitBox } from '../src/lib/pdf/geometry';
import { halves } from '../src/lib/pdf/ranges';
import { makePdf } from './helpers';

const read = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

describe('the pointer over drawing areas', () => {
  it('the signature pad shows a pen in the chosen ink, with a plain fallback', () => {
    const c = penCursor('#1f3a8a');
    expect(c).toMatch(/^url\("data:image\/svg\+xml,[^"]+"\) 2 30, crosshair$/);
    expect(decodeURIComponent(c)).toContain('fill="#1f3a8a"');
    expect(read('src/components/SignaturePad.tsx')).toContain('style={{ cursor: penCursor(ink) }}');
  });

  it('no canvas or touch area can take over "none" from the page', () => {
    expect(read('src/styles.css')).toMatch(/canvas,\s*\.touch-none \{\s*cursor: crosshair;/);
  });
});

describe('a signature stays on the page', () => {
  it('on every page shape', () => {
    for (const ratio of [0.04, 0.8, 1.2, 3, 9]) {
      for (const aspect of [595 / 842, 842 / 595, 16 / 9, 1]) {
        const b = fitBox({ x: 0.56, y: 0.78, width: 0.3 }, ratio, aspect);
        expect(b.x + b.width).toBeLessThanOrEqual(1.000001);
        expect(b.y + b.height).toBeLessThanOrEqual(1.000001);
        expect((b.width * aspect) / b.height).toBeCloseTo(ratio, 5);
      }
    }
  });
  it('and does not move one that already fits', () => {
    expect(fitBox({ x: 0.2, y: 0.3, width: 0.3 }, 3, 595 / 842)).toMatchObject({ x: 0.2, y: 0.3, width: 0.3 });
  });
});

describe('a photo of a signature', () => {
  it('loses its paper even when half of it is in shadow, and keeps the ink', () => {
    const w = 240;
    const h = 120;
    const d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const paper = 235 - (x / w) * 110; // bright on the left, grey on the right
        const v = Math.abs(y - 60) < 3 && x > 20 && x < 220 ? paper * 0.25 : paper;
        d.set([v, v, v, 255], (y * w + x) * 4);
      }
    clearPaper(d, w, h);
    const alpha = (x: number, y: number) => d[(y * w + x) * 4 + 3];
    for (const x of [5, 60, 120, 180, 235]) expect(alpha(x, 20), `paper at ${x}`).toBe(0);
    for (const x of [40, 120, 200]) expect(alpha(x, 60), `ink at ${x}`).toBe(255);
  });
  it('finds nothing in a blank page', () => {
    const d = new Uint8ClampedArray(64 * 64 * 4).fill(255);
    clearPaper(d, 64, 64);
    expect(d.filter((_, i) => i % 4 === 3).every((a) => a === 0)).toBe(true);
  });
});

describe('small things that were wrong', () => {
  it('Metadata keeps the commas between keywords', async () => {
    const out = await writeMetadata(await makePdf(1), { title: '', author: '', subject: '', keywords: 'tax,  annual report , 2026' });
    expect((await readMetadata(out)).keywords).toBe('tax, annual report, 2026');
  });

  it('Split starts with tidy ranges', () => {
    expect([1, 2, 3, 5, 40].map(halves)).toEqual(['1', '1, 2', '1-2, 3', '1-3, 4-5', '1-20, 21-40']);
  });

  it('Compress never says 0% or 100% smaller', () => {
    expect(savedLabel(100_000, 99_900)).toBe('Less than 1% smaller');
    expect(savedLabel(1_000_000, 1_000)).toBe('99% smaller');
    expect(savedLabel(200, 90)).toBe('55% smaller');
  });

  it('tiled watermarks cover the page, and the preview uses the same places', () => {
    const p = tilePoints(595, 842, 180, 40);
    expect(Math.min(...p.map(([x]) => x))).toBeLessThanOrEqual(0);
    expect(Math.max(...p.map(([x]) => x))).toBeGreaterThanOrEqual(595 - 240);
    expect(Math.max(...p.map(([, y]) => y))).toBeGreaterThanOrEqual(842);
    expect(read('src/tools/WatermarkTool.tsx')).toContain('tilePoints(page.w, page.h');
  });

  it("Organize's four buttons share the card's width", () => {
    const src = read('src/tools/OrganizeTool.tsx');
    expect(src).toContain("'grid grid-cols-4'");
    expect(src).not.toContain('size-8');
  });
});
