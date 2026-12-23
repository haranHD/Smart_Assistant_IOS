import { useSyncExternalStore } from 'react';
import { previewInsets } from './previewInsets';

function readBottom() {
  const height = document.documentElement.clientHeight;
  const frame = previewInsets(window.self !== window.top, window.innerWidth, height);
  // The preview paints its own toolbar. Read this synchronously on every mount
  // and ignore transient visual viewport offsets from focus and scrolling.
  if (frame) return frame.bottom;
  const viewport = window.visualViewport;
  if (viewport && viewport.scale !== 1) return 0;
  const visible = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
  return Math.max(0, Math.ceil(height - visible));
}

function subscribe(notify: () => void) {
  const viewport = window.visualViewport;
  window.addEventListener('resize', notify);
  viewport?.addEventListener('resize', notify);
  viewport?.addEventListener('scroll', notify);
  return () => {
    window.removeEventListener('resize', notify);
    viewport?.removeEventListener('resize', notify);
    viewport?.removeEventListener('scroll', notify);
  };
}

const serverBottom = () => 0;

export function useTabInset(bottom: number) {
  const covered = useSyncExternalStore(subscribe, readBottom, serverBottom);
  return Math.max(bottom, covered);
}
