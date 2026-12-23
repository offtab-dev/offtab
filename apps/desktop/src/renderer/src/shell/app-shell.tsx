import { Outlet } from 'react-router';
import { Sidebar } from './sidebar';

export const AppShell = () => {
  return (
    <div className="flex h-full">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};
