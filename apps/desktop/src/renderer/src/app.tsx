import { useAppInfo } from './use-app-info';

export function App() {
  const info = useAppInfo();

  return (
    <main className="flex h-screen flex-col items-center justify-center gap-2 bg-[#151311] text-[#EDEAE5]">
      <h1 className="text-2xl font-semibold">Offtab</h1>
      <p className="text-sm text-[#A8A096]">
        {info ? `Version ${info.version} on ${info.platform}` : 'Loading…'}
      </p>
    </main>
  );
}
