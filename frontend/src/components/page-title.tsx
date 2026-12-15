import { useEffect } from 'react';

/** Sets the browser-tab title while the page it is rendered in is shown (web; no-op on phones). */
export function PageTitle({ title }: { title: string }) {
  const full = title === 'Davaiii' ? title : `${title} · Davaiii`;
  useEffect(() => {
    if (typeof document !== 'undefined') document.title = full;
  }, [full]);
  return null;
}
