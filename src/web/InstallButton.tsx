/** The website's Install button, and the steps for browsers without an install window. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Download, Ellipsis, MonitorDown, Share, SquarePlus, X } from 'lucide-react';
import { Button, IconButton, cx } from '../components/ui';
import { guideFor, openInstallWindow, useCanInstall, type Guide } from './install';

export function InstallButton({ variant }: { variant: 'header' | 'home' }) {
  const can = useCanInstall();
  const [steps, setSteps] = useState(false);
  const click = async () => {
    if (!(await openInstallWindow())) setSteps(true);
  };
  if (!can && !steps) return null;
  return (
    <>
      {variant === 'header' ? (
        <button onClick={click} className="press flex h-9 items-center gap-1.5 rounded-full border border-rule-strong px-3.5 text-[13px] font-semibold hover:bg-sunk">
          <Download className="size-4" aria-hidden /> Install
        </button>
      ) : (
        <Button variant="primary" onClick={click}>
          <Download className="size-4" aria-hidden /> Install Simply PDF
        </Button>
      )}
      {steps && <InstallSteps onClose={() => setSteps(false)} />}
    </>
  );
}

/** The band at the foot of the home page. Gone once the app is installed. */
export function InstallBand() {
  if (!useCanInstall()) return null;
  return (
    <section aria-labelledby="install" className="flex flex-col items-start gap-5 border-t border-rule py-10 lg:flex-row lg:items-center lg:justify-between lg:py-14">
      <div className="max-w-xl space-y-2">
        <h2 id="install" className="text-2xl font-semibold tracking-tight lg:text-[2rem]">
          Keep it on this device
        </h2>
        <p className="leading-relaxed text-ink-2">
          Install Simply PDF and it opens from its own icon, in its own window, with or without internet. It's the same free website and takes a few
          seconds.
        </p>
      </div>
      <InstallButton variant="home" />
    </section>
  );
}

const icon = (I: typeof Share) => <I className="mx-0.5 inline size-[1.15em] align-[-0.2em]" aria-hidden />;

const GUIDES: Record<Guide, { title: string; steps: ReactNode[]; note?: string }> = {
  'ios-safari': {
    title: 'Add Simply PDF to your Home Screen',
    steps: [
      <>Tap {icon(Share)} <b>Share</b>. If you can't see it, tap {icon(Ellipsis)} first.</>,
      <>Scroll down and tap {icon(SquarePlus)} <b>Add to Home Screen</b>.</>,
      <>Leave <b>Open as Web App</b> on if you see it, then tap <b>Add</b>.</>,
    ],
    note: 'Open it from the new icon once while you’re online. After that it works offline too.',
  },
  'ios-browser': {
    title: 'Add Simply PDF to your Home Screen',
    steps: [
      <>Tap {icon(Share)} <b>Share</b>, in the address bar or the browser’s menu.</>,
      <>Scroll down and tap {icon(SquarePlus)} <b>Add to Home Screen</b>.</>,
      <>Tap <b>Add</b>.</>,
    ],
    note: 'No such option? Open this page in Safari and tap Install there.',
  },
  'ios-in-app': {
    title: 'Open this page in Safari first',
    steps: [
      <>This page is open inside another app, which can’t install it. Use that app’s menu to <b>open it in Safari</b>.</>,
      <>Then tap <b>Install</b> again.</>,
    ],
  },
  'mac-safari': {
    title: 'Add Simply PDF to your Dock',
    steps: [
      <>In the menu bar, open <b>File</b>.</>,
      <>Choose <b>Add to Dock</b>, then <b>Add</b>.</>,
    ],
    note: 'Needs macOS Sonoma or later.',
  },
  'firefox-windows': {
    title: 'Add Simply PDF to your taskbar',
    steps: [
      <>Click the <b>web apps</b> icon at the right end of the address bar.</>,
      <>Choose <b>Add to taskbar</b>.</>,
    ],
    note: 'Needs Firefox 143 or later. Edge and Chrome can install it too.',
  },
  'firefox-android': {
    title: 'Add Simply PDF to your Home Screen',
    steps: [
      <>Open Firefox’s menu {icon(Ellipsis)}.</>,
      <>Tap <b>Install</b> or <b>Add to Home screen</b>, then confirm.</>,
    ],
  },
  'chromium-desktop': {
    title: 'Install Simply PDF',
    steps: [
      <>Look for the install icon {icon(MonitorDown)} at the right end of the address bar and click it.</>,
      <>No icon? Open the browser’s menu {icon(Ellipsis)} and look for <b>Install Simply PDF</b>. In Edge it’s under <b>Apps</b>.</>,
    ],
    note: 'If it’s already installed, open it from your Start menu or app list.',
  },
  'chromium-android': {
    title: 'Install Simply PDF',
    steps: [
      <>Open the browser’s menu {icon(Ellipsis)}.</>,
      <>Tap <b>Install app</b> or <b>Add to Home screen</b>, then confirm.</>,
    ],
    note: 'If it’s already installed, its icon is with your other apps.',
  },
  unsupported: { title: 'This browser can’t install websites', steps: [<>Open this page in Edge, Chrome or Safari and tap <b>Install</b> there.</>] },
};

function InstallSteps({ onClose }: { onClose: () => void }) {
  const g = GUIDES[guideFor(navigator.userAgent, navigator.maxTouchPoints)];
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      // The close button is the only control in here: keep focus on it.
      if (e.key === 'Tab') e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, []);

  // Outside the header: its glass blur would trap a fixed element inside it.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="install-dim wc-skip" aria-hidden onClick={onClose} />
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="install-title" className={cx('install-sheet relative w-full max-w-md rounded-t-[28px] border border-rule bg-sheet p-6 shadow-sheet sm:rounded-[28px]')}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="install-title" className="pt-1.5 text-xl leading-tight font-semibold tracking-tight">
            {g.title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </div>
        <ol className="mt-5 space-y-4">
          {g.steps.map((s, i) => (
            <li key={i} className="flex gap-3.5 text-[15px] leading-relaxed text-ink-2 [&_b]:font-semibold [&_b]:text-ink">
              <span className="num flex size-7 shrink-0 items-center justify-center rounded-full bg-tile text-[12px] font-semibold text-ink" aria-hidden>
                {i + 1}
              </span>
              <span className="min-w-0 pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
        {g.note && <p className="mt-5 border-t border-rule pt-4 text-[13px] leading-relaxed text-ink-3">{g.note}</p>}
      </div>
    </div>,
    document.body,
  );
}
