/**
 * Website only: the morphing pointer.
 *
 * With a mouse or trackpad, the pointer is a small ink dot with a soft glass
 * halo that trails it, and the halo stretches in the direction you move.
 * Over anything you can click, the halo snaps to that control and takes its
 * shape (a highlight behind it), and the control lifts and leans towards the
 * pointer on a slightly loose spring, so it pops and settles with a small
 * wobble. Large cards only lift. Text fields, drawing areas and drag handles
 * keep the system pointer, because they need its precision.
 *
 * Off on touch screens, with Motion set to Still, or when the device asks for
 * reduced motion. The Android app never includes this file.
 */
import { useEffect } from 'react';
import { resolvedMotion, useSettings } from '../lib/store';

const CLICKABLE =
  'a[href], button, [role="button"], [role="radio"], [role="tab"], [role="switch"], [role="option"], [role="checkbox"], summary, label[for]';
// Places that need the real pointer: typing, drawing, dragging, resizing.
const NATIVE = 'input, textarea, select, [contenteditable="true"], canvas, .touch-none, .cursor-move, .cursor-grab, .cursor-nwse-resize';
// Anything bigger than this gets a lift, not a morph (a highlight that big would look heavy).
const MAX_W = 420;
const MAX_H = 180;

type Spring = { v: number; vel: number; to: number };
const spring = (v: number): Spring => ({ v, vel: 0, to: v });
function step(s: Spring, k: number, c: number, dt: number) {
  const a = k * (s.to - s.v) - c * s.vel;
  s.vel += a * dt;
  s.v += s.vel * dt;
}
const settled = (s: Spring) => Math.abs(s.to - s.v) < 0.01 && Math.abs(s.vel) < 0.01;

/** An element we are lifting, or letting go of. */
type Lift = { el: HTMLElement; x: Spring; y: Spring; s: Spring; done: boolean };

export function WebCursor() {
  const { motion } = useSettings();
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine.matches || resolvedMotion() === 'off') return;
    const gentle = resolvedMotion() === 'gentle';
    // A looser spring wobbles more; Gentle motion settles without it.
    const LIFT_K = 420;
    const LIFT_C = gentle ? 34 : 15;

    const root = document.createElement('div');
    root.className = 'wc';
    root.setAttribute('aria-hidden', 'true');
    const halo = document.createElement('div');
    halo.className = 'wc-halo';
    const dot = document.createElement('div');
    dot.className = 'wc-dot';
    root.append(halo, dot);
    document.body.append(root);
    document.documentElement.classList.add('wc-on');

    let px = -100;
    let py = -100;
    let seen = false;
    let down = false;
    let lastX = 0;
    let lastY = 0;
    let speed = 0;
    let angle = 0;
    // The halo: centre, size, corner radius and press squash, all on springs.
    const hx = spring(px);
    const hy = spring(py);
    const hw = spring(34);
    const hh = spring(34);
    const hr = spring(17);
    const press = spring(1);
    const dotScale = spring(1);

    let target: HTMLElement | null = null;
    let mode: 'free' | 'morph' | 'lift' | 'native' = 'free';
    let radius = 17;
    const lifts: Lift[] = [];

    const liftOf = (el: HTMLElement) => {
      let l = lifts.find((x) => x.el === el);
      if (!l) {
        l = { el, x: spring(0), y: spring(0), s: spring(1), done: false };
        lifts.push(l);
      }
      l.done = false;
      return l;
    };

    const pick = (node: EventTarget | null) => {
      const el = node instanceof Element ? node : null;
      if (!el) return { kind: 'free' as const, el: null };
      if (el.closest(NATIVE)) return { kind: 'native' as const, el: null };
      const hit = el.closest<HTMLElement>(CLICKABLE);
      if (!hit || hit.matches(':disabled, [aria-disabled="true"]') || hit.closest('.wc-skip')) return { kind: 'free' as const, el: null };
      const r = hit.getBoundingClientRect();
      return { kind: r.width > MAX_W || r.height > MAX_H ? ('lift' as const) : ('morph' as const), el: hit };
    };

    const enter = (el: HTMLElement | null, kind: typeof mode) => {
      if (el === target && kind === mode) return;
      if (target) {
        const old = liftOf(target);
        old.x.to = 0;
        old.y.to = 0;
        old.s.to = 1;
      }
      target = el;
      mode = kind;
      if (el && kind === 'morph') {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 10, r.height / 2) + 5;
      }
      root.dataset.mode = kind;
    };

    // Put the halo straight under the pointer, at rest, with nothing carried
    // over from before (no glide across the screen, no leftover stretch).
    const jumpTo = (x: number, y: number) => {
      for (const s of [hx, hy, hw, hh, hr, press, dotScale]) s.vel = 0;
      hx.v = hx.to = x;
      hy.v = hy.to = y;
      hw.v = hw.to = hh.v = hh.to = 34;
      hr.v = hr.to = 17;
      press.v = press.to = 1;
      dotScale.v = dotScale.to = 1;
      lastX = x;
      lastY = y;
      speed = 0;
    };
    // The page stopped seeing the pointer: a file picker or other dialog
    // opened, the window or tab lost focus, or the pointer left the window.
    // The real pointer may be anywhere when it comes back, so hide the halo
    // now and bring it back exactly where the pointer next appears.
    let lost = false;
    let lastMoveT = 0;
    const lose = () => {
      lost = true;
      down = false;
      root.classList.remove('is-on');
      enter(null, 'free');
    };

    // Bring the halo back exactly under the pointer.
    const appear = (x: number, y: number) => {
      seen = true;
      lost = false;
      jumpTo(x, y);
      root.classList.add('is-on');
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const now = performance.now();
      const gap = now - lastMoveT;
      lastMoveT = now;
      // After a dialog or a page change, Chrome sends a made-up move at the
      // last place it saw the pointer (where you clicked), with no movement.
      // The real pointer is somewhere else by then: wait for a real move.
      if (lost && e.movementX === 0 && e.movementY === 0) return;
      const far = Math.hypot(e.clientX - px, e.clientY - py) > 80;
      px = e.clientX;
      py = e.clientY;
      // First sight, back after being lost, or a sudden leap after a pause in
      // events: appear right there instead of gliding across the page.
      if (!seen || lost || (far && gap > 150)) appear(px, py);
      const p = pick(e.target);
      enter(p.el, p.kind);
    };
    const onDown = (e: PointerEvent) => {
      down = true;
      // A click without a move first (e.g. right after a file was chosen).
      if ((lost || !seen) && (e.pointerType === 'mouse' || e.pointerType === 'pen')) {
        px = e.clientX;
        py = e.clientY;
        appear(px, py);
        const p = pick(e.target);
        enter(p.el, p.kind);
      }
    };
    const onUp = () => {
      down = false;
    };
    const onLeave = () => lose();
    const onEnter = () => {
      /* shown again on the next move, exactly under the pointer */
    };
    const onBlur = () => lose();
    const onHidden = () => {
      if (document.visibilityState === 'hidden') lose();
    };
    // Choosing a file: the picker takes over before (and sometimes without) a blur.
    const onPick = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLInputElement && t.type === 'file') lose();
    };
    // Scrolling moves things under a still pointer: look again.
    const onScroll = () => {
      if (!seen || lost) return;
      const p = pick(document.elementFromPoint(px, py));
      enter(p.el, p.kind);
    };

    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    addEventListener('pointerup', onUp, { passive: true });
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.documentElement.addEventListener('pointerenter', onEnter);
    addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onHidden);
    document.addEventListener('click', onPick, true);
    document.addEventListener('change', onPick, true);

    let raf = 0;
    let prev = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - prev) / 1000);
      prev = now;

      // Speed and direction for the stretch while moving freely.
      const dx = px - lastX;
      const dy = py - lastY;
      lastX = px;
      lastY = py;
      const v = Math.hypot(dx, dy) / Math.max(dt, 0.001);
      speed += (v - speed) * 0.25;
      if (v > 30) angle = Math.atan2(dy, dx);

      if (target && !target.isConnected) enter(null, 'free');

      if (target && mode === 'morph') {
        const lift = liftOf(target);
        const r = target.getBoundingClientRect();
        // The element's own lean is part of its box: take it out.
        const cx = r.left + r.width / 2 - lift.x.v;
        const cy = r.top + r.height / 2 - lift.y.v;
        const ox = Math.max(-1, Math.min(1, (px - cx) / (r.width / 2 || 1)));
        const oy = Math.max(-1, Math.min(1, (py - cy) / (r.height / 2 || 1)));
        // Lean towards the pointer: small controls more, wide ones less.
        const lean = Math.min(6, 2 + 260 / Math.max(r.width, 40));
        lift.x.to = ox * lean;
        lift.y.to = oy * lean * 0.7;
        lift.s.to = down ? 0.97 : r.width < 64 ? 1.1 : r.width < 160 ? 1.06 : 1.035;
        const pad = r.height < 44 ? 5 : 4;
        hx.to = cx + lift.x.to * 1.4;
        hy.to = cy + lift.y.to * 1.4;
        hw.to = (r.width + pad * 2) * lift.s.to;
        hh.to = (r.height + pad * 2) * lift.s.to;
        hr.to = radius;
        dotScale.to = 0;
      } else if (target && mode === 'lift') {
        const lift = liftOf(target);
        const r = target.getBoundingClientRect();
        const cx = r.left + r.width / 2 - lift.x.v;
        const cy = r.top + r.height / 2 - lift.y.v;
        lift.x.to = ((px - cx) / (r.width / 2 || 1)) * 3;
        lift.y.to = -3 + ((py - cy) / (r.height / 2 || 1)) * 2;
        lift.s.to = down ? 0.99 : 1.015;
        hx.to = px;
        hy.to = py;
        hw.to = hh.to = 52;
        hr.to = 26;
        dotScale.to = 1;
      } else {
        hx.to = px;
        hy.to = py;
        hw.to = hh.to = 34;
        hr.to = 17;
        dotScale.to = mode === 'native' ? 0 : 1;
      }
      press.to = down && mode !== 'morph' ? 0.78 : 1;

      // Snapping to a control is quick and firm; trailing the pointer is softer.
      const k = mode === 'morph' ? 520 : 560;
      const c = mode === 'morph' ? 34 : 38;
      step(hx, k, c, dt);
      step(hy, k, c, dt);
      step(hw, 380, 26, dt);
      step(hh, 380, 26, dt);
      step(hr, 380, 26, dt);
      step(press, 600, 22, dt);
      step(dotScale, 500, 30, dt);

      const free = mode === 'free' || mode === 'lift';
      const stretch = free ? Math.min(0.45, speed / 2600) : 0;
      const w = Math.max(0, hw.v);
      const h = Math.max(0, hh.v);
      halo.style.width = `${w}px`;
      halo.style.height = `${h}px`;
      halo.style.borderRadius = `${Math.max(0, hr.v)}px`;
      halo.style.transform =
        `translate3d(${hx.v - w / 2}px, ${hy.v - h / 2}px, 0)` +
        (stretch > 0.01 ? ` rotate(${angle}rad) scale(${(1 + stretch) * press.v}, ${(1 - stretch * 0.45) * press.v}) rotate(${-angle}rad)` : ` scale(${press.v})`);
      dot.style.transform = `translate3d(${px - 4}px, ${py - 4}px, 0) scale(${Math.max(0, dotScale.v)})`;

      // The lifted controls: lean, pop and wobble, then let go cleanly.
      for (let i = lifts.length - 1; i >= 0; i--) {
        const l = lifts[i];
        step(l.x, LIFT_K, LIFT_C, dt);
        step(l.y, LIFT_K, LIFT_C, dt);
        step(l.s, LIFT_K, LIFT_C, dt);
        const resting = l.el !== target && settled(l.x) && settled(l.y) && settled(l.s) && l.s.to === 1;
        if (resting || !l.el.isConnected) {
          l.el.style.translate = '';
          l.el.style.scale = '';
          l.el.classList.remove('wc-lifted');
          lifts.splice(i, 1);
          continue;
        }
        l.el.style.translate = `${l.x.v.toFixed(2)}px ${l.y.v.toFixed(2)}px`;
        l.el.style.scale = l.s.v.toFixed(4);
        l.el.classList.toggle('wc-lifted', l.el === target);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      removeEventListener('scroll', onScroll, { capture: true });
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.documentElement.removeEventListener('pointerenter', onEnter);
      removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onHidden);
      document.removeEventListener('click', onPick, true);
      document.removeEventListener('change', onPick, true);
      document.documentElement.classList.remove('wc-on');
      for (const l of lifts) {
        l.el.style.translate = '';
        l.el.style.scale = '';
        l.el.classList.remove('wc-lifted');
      }
      root.remove();
    };
  }, [motion]);
  return null;
}
