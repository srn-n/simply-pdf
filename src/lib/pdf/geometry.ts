import type { PDFPage } from 'pdf-lib';

/**
 * Pages can carry a /Rotate value, so "the bottom of the page" as a reader
 * sees it is not always the bottom of the MediaBox. These helpers work in
 * *visual* coordinates (origin bottom-left of the page as displayed) and map
 * them to PDF user space, so stamps, numbers and signatures land where the
 * person put them and read the right way up.
 */

export interface VisualFrame {
  /** Width of the page as displayed */
  width: number;
  /** Height of the page as displayed */
  height: number;
  rotation: 0 | 90 | 180 | 270;
  toUser: (vx: number, vy: number) => { x: number; y: number };
}

export function normalizeRotation(angle: number): 0 | 90 | 180 | 270 {
  const r = (((Math.round(angle / 90) * 90) % 360) + 360) % 360;
  return r as 0 | 90 | 180 | 270;
}

export function visualFrame(page: PDFPage): VisualFrame {
  const box = page.getCropBox();
  const { x: x0, y: y0, width: w, height: h } = box;
  const rotation = normalizeRotation(page.getRotation().angle);
  const swapped = rotation === 90 || rotation === 270;

  const toUser = (vx: number, vy: number) => {
    switch (rotation) {
      case 90:
        return { x: x0 + w - vy, y: y0 + vx };
      case 180:
        return { x: x0 + w - vx, y: y0 + h - vy };
      case 270:
        return { x: x0 + vy, y: y0 + h - vx };
      default:
        return { x: x0 + vx, y: y0 + vy };
    }
  };

  return { width: swapped ? h : w, height: swapped ? w : h, rotation, toUser };
}

/**
 * Keeps a stamp (a signature) on the page. Everything is a fraction of the
 * page as displayed: x and y from its top left corner. `ratio` is the
 * picture's width / height, `aspect` the page's. The preview and the saved
 * file both use this, so what you see is what you get.
 */
export function fitBox(box: { x: number; y: number; width: number }, ratio: number, aspect: number) {
  let width = Math.min(1, Math.max(0.01, box.width));
  let height = (width * aspect) / ratio;
  if (height > 1) {
    height = 1;
    width = ratio / aspect;
  }
  return {
    x: Math.min(1 - width, Math.max(0, box.x)),
    y: Math.min(1 - height, Math.max(0, box.y)),
    width,
    height,
  };
}
