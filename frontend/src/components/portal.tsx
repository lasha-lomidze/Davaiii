import type { ReactNode } from 'react';

/** Native: no DOM portal; overlays there use Modal instead. Renders children in place. */
export function Portal({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
