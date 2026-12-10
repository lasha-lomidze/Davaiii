import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Web: render children at the end of <body>, outside any clipping or stacking context. */
export function Portal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
