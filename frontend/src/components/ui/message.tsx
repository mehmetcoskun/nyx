import type { ReactNode } from 'react';

export function Message({ children }: { children: ReactNode }) {
  return <p className="m-0 px-3.5 py-6 text-muted">{children}</p>;
}
