/**
 * Website, desktop: every tool in a list beside the tool you're using. It stays
 * mounted while you move between tools, so the dark highlight slides (and
 * stretches on the way) from the old tool to the new one.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { SECTIONS, TOOLS, type ToolId } from '../tools/registry';
import { Link } from '../components/Shell';
import { ToolIcon } from '../components/icons';
import { cx } from '../components/ui';

export function ToolRail({ current }: { current: ToolId }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ y: number; h: number; w: number; x: number } | null>(null);
  const [moves, setMoves] = useState(0);
  const last = useRef<ToolId | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLAnchorElement>(`a[data-tool="${current}"]`);
      setBox(el ? { y: el.offsetTop, h: el.offsetHeight, w: el.offsetWidth, x: el.offsetLeft } : null);
    };
    measure();
    if (last.current && last.current !== current) setMoves((m) => m + 1);
    last.current = current;
    const ro = new ResizeObserver(measure);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [current]);

  return (
    <nav aria-label="All tools" className="hidden lg:block">
      <div className="sticky top-16 max-h-[calc(100svh-4rem)] overflow-y-auto py-10 pr-2">
        <div ref={wrap} className="relative space-y-5">
          <span
            aria-hidden
            className={cx('rail-bubble', moves === 0 && 'is-still')}
            style={{ transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`, width: box?.w ?? 0, height: box?.h ?? 0, opacity: box ? 1 : 0 }}
          >
            <span key={moves} />
          </span>
          {SECTIONS.map((s) => (
            <div key={s.id}>
              <p className="px-3 pb-1.5 text-[12px] font-semibold text-ink-3">{s.label}</p>
              <ul>
                {TOOLS.filter((t) => t.section === s.id).map((t) => {
                  const on = t.id === current;
                  return (
                    <li key={t.id}>
                      <Link
                        to={`/${t.slug}`}
                        data-tool={t.id}
                        aria-current={on ? 'page' : undefined}
                        className={cx(
                          'nav-link wc-plain relative z-10 flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px]',
                          on ? 'font-semibold text-paper' : 'text-ink-2 hover:bg-sunk hover:text-ink',
                        )}
                      >
                        <ToolIcon name={t.icon} className="size-4 shrink-0" />
                        <span className="truncate">{t.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
