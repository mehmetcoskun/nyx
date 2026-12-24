import type { ReactNode } from 'react';

// Text over the brain: the empty space around it lets the pointer through to the neurons.
export function Scene({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none flex min-h-0 flex-1 [scrollbar-width:none] flex-col items-start justify-center-safe overflow-y-auto px-10 pb-[30px] max-md:px-4 max-md:pt-5 [&>*]:pointer-events-auto [&>h1]:pointer-events-none">
      {children}
    </div>
  );
}
