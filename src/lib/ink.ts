/**
 * Makes the paper in a photo of a signature see-through and keeps the ink.
 *
 * Phone photos are rarely lit evenly: one side of the paper is often in
 * shadow and looks grey. So the paper's brightness is measured in small
 * blocks across the picture, and each spot is judged against the paper right
 * around it instead of against pure white.
 */
export function clearPaper(d: Uint8ClampedArray, w: number, h: number): void {
  const block = Math.max(12, Math.round(Math.max(w, h) / 24));
  const cols = Math.ceil(w / block);
  const rows = Math.ceil(h / block);
  // See-through spots count as white paper.
  const lum = (i: number) => {
    const a = d[i + 3] / 255;
    return (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * a + 255 * (1 - a);
  };

  // The paper in each block: the level only its brightest quarter goes above.
  const paper = new Float32Array(cols * rows);
  const counts = new Uint32Array(256);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      counts.fill(0);
      let n = 0;
      for (let y = r * block; y < Math.min(h, (r + 1) * block); y += 2) {
        for (let x = c * block; x < Math.min(w, (c + 1) * block); x += 2, n++) counts[Math.min(255, Math.round(lum((y * w + x) * 4)))]++;
      }
      let level = 255;
      for (let above = 0; level > 0 && (above += counts[level]) < n / 4; level--);
      paper[r * cols + c] = level;
    }
  }
  // A block full of ink takes its paper from its neighbours.
  const around = paper.map((_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    let best = 60;
    for (let y = Math.max(0, r - 1); y <= Math.min(rows - 1, r + 1); y++)
      for (let x = Math.max(0, c - 1); x <= Math.min(cols - 1, c + 1); x++) best = Math.max(best, paper[y * cols + x]);
    return best;
  });

  for (let y = 0; y < h; y++) {
    const fy = Math.min(rows - 1, Math.max(0, y / block - 0.5));
    const r0 = Math.floor(fy);
    const r1 = Math.min(rows - 1, r0 + 1);
    for (let x = 0; x < w; x++) {
      const fx = Math.min(cols - 1, Math.max(0, x / block - 0.5));
      const c0 = Math.floor(fx);
      const c1 = Math.min(cols - 1, c0 + 1);
      const top = around[r0 * cols + c0] * (1 - fx + c0) + around[r0 * cols + c1] * (fx - c0);
      const bottom = around[r1 * cols + c0] * (1 - fx + c0) + around[r1 * cols + c1] * (fx - c0);
      const i = (y * w + x) * 4;
      const share = lum(i) / (top * (1 - fy + r0) + bottom * (fy - r0));
      // Paper goes fully clear; the ink's edge fades smoothly instead of going jagged.
      const alpha = share > 0.78 ? 0 : share < 0.5 ? 255 : Math.round(((0.78 - share) / 0.28) * 255);
      d[i + 3] = Math.min(d[i + 3], alpha);
    }
  }
}
