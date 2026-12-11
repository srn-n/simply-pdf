/**
 * Website only: once the page is idle, load every tool in the background, so
 * opening or switching tools shows the tool straight away instead of a brief
 * "Getting the tool ready…" card. The modules are the same chunks ToolPage
 * imports, so nothing is downloaded twice. The service worker caches them for
 * offline use anyway.
 */
import type { ComponentType } from 'react';
import type { ToolId } from '../tools/registry';

type Mod = { default: ComponentType<{ variant?: 'organize' | 'rotate' }> };

const LOADERS: Record<ToolId, () => Promise<Mod>> = {
  merge: () => import('../tools/MergeTool') as Promise<Mod>,
  split: () => import('../tools/SplitTool') as Promise<Mod>,
  compress: () => import('../tools/CompressTool') as Promise<Mod>,
  organize: () => import('../tools/OrganizeTool') as Promise<Mod>,
  rotate: () => import('../tools/OrganizeTool') as Promise<Mod>,
  'jpg-to-pdf': () => import('../tools/ImagesTool') as Promise<Mod>,
  'pdf-to-jpg': () => import('../tools/PdfToImagesTool') as Promise<Mod>,
  'text-to-pdf': () => import('../tools/TextTool') as Promise<Mod>,
  sign: () => import('../tools/SignTool') as Promise<Mod>,
  watermark: () => import('../tools/WatermarkTool') as Promise<Mod>,
  'page-numbers': () => import('../tools/PageNumbersTool') as Promise<Mod>,
  'pdf-to-text': () => import('../tools/PdfToTextTool') as Promise<Mod>,
  metadata: () => import('../tools/MetadataTool') as Promise<Mod>,
};

// The small pages behind the header links, preloaded the same way.
export type PageId = 'recent' | 'settings' | 'privacy';
const PAGE_LOADERS: Record<PageId, () => Promise<{ default: ComponentType }>> = {
  recent: () => import('../pages/Recent'),
  settings: () => import('../pages/Settings'),
  privacy: () => import('../pages/Privacy'),
};
const readyPages = new Map<PageId, ComponentType>();
export function readyPage(id: PageId): ComponentType | undefined {
  return readyPages.get(id);
}

/** Tools whose code has arrived, ready to render without suspending. */
const ready = new Map<ToolId, ComponentType>();

export function readyTool(id: ToolId): ComponentType | undefined {
  return ready.get(id);
}

let started = false;
export function preloadTools() {
  if (started) return;
  started = true;
  const load = async () => {
    for (const id of Object.keys(PAGE_LOADERS) as PageId[]) {
      try {
        readyPages.set(id, (await PAGE_LOADERS[id]()).default);
      } catch {
        /* loads when opened instead */
      }
    }
    for (const id of Object.keys(LOADERS) as ToolId[]) {
      try {
        const m = await LOADERS[id]();
        const C = m.default;
        ready.set(id, id === 'rotate' ? () => <C variant="rotate" /> : (C as ComponentType));
      } catch {
        /* offline or blocked: the tool still loads when opened */
      }
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(() => void load(), { timeout: 3000 });
  else setTimeout(() => void load(), 1200);
}
