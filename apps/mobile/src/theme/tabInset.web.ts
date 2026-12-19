import { useEffect, useState } from 'react';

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
      const visible = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
      const covered = Math.max(0, Math.ceil(height - visible));
      const embeddedPhone =
        window.self !== window.top && window.innerWidth <= 480 && height > window.innerWidth;
      // Leave the selection dot clear of the embedded browser toolbar.
      const previewInset = embeddedPhone && !bottom && !covered ? 84 : 0;
      setInset(Math.max(bottom, covered, previewInset));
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
