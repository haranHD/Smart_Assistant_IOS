import { useEffect, useState } from 'react';
import { previewInsets } from './previewInsets';

// Mobile Safari can report a layout viewport taller than its visible area.
// Some embedded phone previews draw the browser controls over the iframe
// without reporting either a safe inset or a reduced visual viewport.
export function useTabInset(bottom: number) {
  const [inset, setInset] = useState(bottom);
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      if (viewport && viewport.scale !== 1) return;
      const height = document.documentElement.clientHeight;
      const frame = previewInsets(window.self !== window.top, window.innerWidth, height);
      if (frame) {
        // Ignore transient visualViewport shifts caused by opening/closing modals.
        setInset(Math.max(bottom, frame.bottom));
        return;
      }
      const visible = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
      const covered = Math.max(0, Math.ceil(height - visible));
      setInset(Math.max(bottom, covered));
    };
    update();
    window.addEventListener('resize', update);
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('resize', update);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
    };
  }, [bottom]);
  return Math.max(bottom, inset);
}
