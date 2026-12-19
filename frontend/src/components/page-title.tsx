import { useEffect } from 'react';

import { useT } from '@/i18n/language';

/** Sets the browser-tab title while the page it is rendered in is shown (web; no-op on phones). */
export function PageTitle({ title }: { title: string }) {
  const t = useT();
  const full = title === 'Davaiii' ? title : `${t(title)} · Davaiii`;
  useEffect(() => {
    if (typeof document !== 'undefined') document.title = full;
  }, [full]);
  return null;
}
