import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';
import { WEB_BUILD } from '../lib/edition';
import { cannotOpenImage } from '../lib/images';
import { clearPaper } from '../lib/ink';
import { Button, Notice, cx } from './ui';

export interface Signature {
  dataUrl: string;
  /** width / height */
  ratio: number;
}

type Point = { x: number; y: number; w: number };

const INKS = [
  { value: '#15161a', label: 'Black' },
  { value: '#1f3a8a', label: 'Blue' },
];

/**
 * The pointer over the drawing area: a pen with its nib in the chosen ink. The
 * line starts and ends exactly at the nib. A browser that can't show the
 * picture shows a cross instead.
 *
 * It has to be set on the canvas itself: the website hides the system pointer
 * everywhere else (WebCursor), and a canvas with no pointer of its own takes
 * over "none" from the page around it.
 */
export function penCursor(ink: string): string {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
    '<path d="M2 30 6.4 20.6 21.9 5.1a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11.4 25.6z" fill="#fff" stroke="#15161a" stroke-width="1.5" stroke-linejoin="round"/>' +
    `<path d="M2 30 6.4 20.6 11.4 25.6z" fill="${ink}" stroke="${ink}" stroke-linejoin="round"/>` +
    '<path d="m19 8 5 5" stroke="#15161a" stroke-width="1.5"/></svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 30, crosshair`;
}

/** Crops a canvas to the bounding box of its non-transparent pixels. */
export function cropToInk(src: HTMLCanvasElement, pad = 8): Signature | null {
  const ctx = src.getContext('2d')!;
  const { width, height } = src;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width,
    minY = height,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')!.drawImage(src, minX, minY, w, h, 0, 0, w, h);
  return { dataUrl: out.toDataURL('image/png'), ratio: w / h };
}

export function DrawPad({ onChange }: { onChange: (s: Signature | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const current = useRef<Point[] | null>(null);
  // The one finger, pen or mouse that is drawing. Others (a resting palm) are ignored.
  const drawing = useRef<{ id: number; type: string } | null>(null);
  const [ink, setInk] = useState(INKS[0].value);
  const [count, setCount] = useState(0);
  const [inking, setInking] = useState(false);

  const redraw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of [...strokes.current, ...(current.current ? [current.current] : [])]) {
      if (s.length === 1) {
        ctx.beginPath();
        ctx.arc(s[0].x, s[0].y, s[0].w / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (let i = 1; i < s.length; i++) {
        const a = s[i - 1];
        const b = s[i];
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        ctx.lineWidth = (a.w + b.w) / 2;
        ctx.beginPath();
        ctx.moveTo(i === 1 ? a.x : (s[i - 2].x + a.x) / 2, i === 1 ? a.y : (s[i - 2].y + a.y) / 2);
        ctx.quadraticCurveTo(a.x, a.y, m.x, m.y);
        // The curve stops halfway to the last point: carry it on, so the line
        // reaches the pen's nib.
        if (i === s.length - 1) ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }, [ink]);

  // Match the canvas to its on-screen size at full device resolution.
  useEffect(() => {
    const c = canvasRef.current!;
    const fit = () => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const rect = c.getBoundingClientRect();
      if (!rect.width || !rect.height) return; // hidden: keep what's drawn
      // Rotating the phone changes the width but not the height, so each axis
      // scales on its own; line weight follows the smaller change.
      const scaleX = (rect.width * dpr) / (c.width || 1);
      const scaleY = (rect.height * dpr) / (c.height || 1);
      if (c.width && c.height && (Math.abs(scaleX - 1) > 0.01 || Math.abs(scaleY - 1) > 0.01)) {
        const sw = Math.min(scaleX, scaleY);
        strokes.current = strokes.current.map((s) => s.map((p) => ({ x: p.x * scaleX, y: p.y * scaleY, w: p.w * sw })));
      }
      c.width = Math.round(rect.width * dpr);
      c.height = Math.round(rect.height * dpr);
      redraw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    return () => ro.disconnect();
  }, [redraw]);

  useEffect(() => {
    redraw();
    if (strokes.current.length) onChange(cropToInk(canvasRef.current!));
  }, [ink, redraw, onChange]);

  const point = (e: React.PointerEvent): Point => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    const dpr = c.width / rect.width;
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr, w: (1.6 + pressure * 3.2) * dpr };
  };

  const finish = (e: React.PointerEvent) => {
    if (e.pointerId !== drawing.current?.id) return;
    drawing.current = null;
    setInking(false);
    if (!current.current) return;
    strokes.current.push(current.current);
    current.current = null;
    setCount(strokes.current.length);
    redraw();
    onChange(cropToInk(canvasRef.current!));
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <canvas
          ref={canvasRef}
          aria-label="Signature drawing area. Draw with your finger, mouse or pen."
          className="block h-44 w-full touch-none rounded-2xl border border-rule bg-white"
          style={{ cursor: penCursor(ink) }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            // One line at a time, but a pen takes over from a hand already resting on the screen.
            if (drawing.current && !(e.pointerType === 'pen' && drawing.current.type === 'touch')) return;
            drawing.current = { id: e.pointerId, type: e.pointerType };
            setInking(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            current.current = [point(e)];
            redraw();
          }}
          onPointerMove={(e) => {
            if (!current.current || e.pointerId !== drawing.current?.id) return;
            const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
            for (const ev of events.length ? events : [e.nativeEvent]) current.current.push(point(ev as unknown as React.PointerEvent));
            redraw();
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
        {/* The line to sign on. The website marks where it starts, like a paper form. */}
        <div className={cx('pointer-events-none absolute right-6 bottom-10 border-b border-dashed', WEB_BUILD ? 'left-11 border-black/40' : 'left-6 border-black/15')} />
        {WEB_BUILD && (
          <span aria-hidden className="pointer-events-none absolute bottom-[2.1rem] left-5 text-xl leading-none text-black/55">
            ×
          </span>
        )}
        {count === 0 && !inking && (
          <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-sm text-black/35">
            Sign here
            {WEB_BUILD && <span className="mt-0.5 hidden text-xs text-black/50 pointer-fine:block">Hold the button down to draw, let go to stop</span>}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5" role="radiogroup" aria-label="Ink colour">
          {INKS.map((i) => (
            <button
              key={i.value}
              role="radio"
              aria-checked={ink === i.value}
              aria-label={i.label}
              onClick={() => setInk(i.value)}
              className={cx('size-8 rounded-full border-2 transition-transform', ink === i.value ? 'scale-110 border-ink' : 'border-transparent')}
            >
              <span className="block size-full rounded-full border-2 border-sheet" style={{ background: i.value }} />
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="ghost"
            disabled={count === 0}
            icon={<Undo2 className="size-4" aria-hidden />}
            onClick={() => {
              strokes.current.pop();
              setCount(strokes.current.length);
              redraw();
              onChange(strokes.current.length ? cropToInk(canvasRef.current!) : null);
            }}
          >
            Undo
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={count === 0}
            icon={<Eraser className="size-4" aria-hidden />}
            onClick={() => {
              strokes.current = [];
              setCount(0);
              redraw();
              onChange(null);
            }}
          >
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}

const TYPE_FONTS = [
  { value: 'script', label: 'Handwritten', css: "'Caveat', cursive", weight: 600 },
  { value: 'sans', label: 'Plain', css: "'Hanken Grotesk Variable', sans-serif", weight: 500 },
] as const;

export async function renderTyped(text: string, font: (typeof TYPE_FONTS)[number], color: string): Promise<Signature | null> {
  if (!text.trim()) return null;
  const size = 140;
  const spec = `${font.weight} ${size}px ${font.css}`;
  try {
    await document.fonts.load(spec, text);
  } catch {
    /* falls back to whatever is available */
  }
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  ctx.font = spec;
  const w = Math.ceil(ctx.measureText(text).width) + 80;
  c.width = Math.min(4000, w);
  c.height = size * 1.8;
  ctx.font = spec;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 40, c.height / 2);
  return cropToInk(c, 12);
}

export function TypePad({ onChange }: { onChange: (s: Signature | null) => void }) {
  const [text, setText] = useState('');
  const [font, setFont] = useState<(typeof TYPE_FONTS)[number]['value']>('script');
  const def = TYPE_FONTS.find((f) => f.value === font)!;

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const s = await renderTyped(text, def, '#15161a');
      if (!cancelled) onChange(s);
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [text, def, onChange]);

  return (
    <div className="space-y-3">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Your name"
        aria-label="Type your name"
        autoComplete="name"
        className="h-24 w-full rounded-2xl border border-rule bg-white px-5 text-center text-4xl text-[#15161a] placeholder:text-black/25 focus:border-ink focus:outline-none"
        style={{ fontFamily: def.css, fontWeight: def.weight }}
      />
      <div className="flex gap-2">
        {TYPE_FONTS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFont(f.value)}
            aria-pressed={font === f.value}
            className={cx(
              'h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors',
              font === f.value ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-2 hover:border-ink',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function UploadPad({ onChange }: { onChange: (s: Signature | null) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [removeBg, setRemoveBg] = useState(true);
  const [preview, setPreview] = useState<Signature | null>(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    (async () => {
      try {
        const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas');
        c.width = Math.round(bmp.width * scale);
        c.height = Math.round(bmp.height * scale);
        const ctx = c.getContext('2d')!;
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        bmp.close();
        if (removeBg) {
          const img = ctx.getImageData(0, 0, c.width, c.height);
          clearPaper(img.data, c.width, c.height);
          ctx.putImageData(img, 0, 0);
        }
        const s = cropToInk(c, 6);
        if (!cancelled) {
          setPreview(s);
          setProblem(s ? '' : `No ink could be found in ${file.name}. Try a clearer photo, with dark ink on white paper.`);
          onChange(s);
        }
      } catch {
        if (!cancelled) {
          setPreview(null);
          setProblem(cannotOpenImage(file));
          onChange(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file, removeBg, onChange]);

  return (
    <div className="space-y-3">
      <label className="flex h-44 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-rule-strong bg-white p-4 hover:border-ink">
        {preview ? (
          <img src={preview.dataUrl} alt="Your signature" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-center text-sm text-black/45">
            Choose a photo of your signature
            <br />
            <span className="text-xs">dark ink on white paper works best</span>
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            // Closing the picker without choosing keeps the picture already there.
            const f = e.target.files?.[0];
            if (f) setFile(f);
            e.target.value = '';
          }}
        />
      </label>
      {problem && <Notice tone="error">{problem}</Notice>}
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} className="size-4 accent-[var(--ink)]" />
        Remove the paper background
      </label>
    </div>
  );
}
