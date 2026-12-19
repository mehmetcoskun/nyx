import { createRootRoute, Outlet } from '@tanstack/react-router';
import { AppHeader } from '@/components/layout/app-header';

export const Route = createRootRoute({
  component: () => (
    <div className="flex h-full min-h-[680px] flex-col">
      <AppHeader />
      <main className="flex min-h-0 flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  ),
});
