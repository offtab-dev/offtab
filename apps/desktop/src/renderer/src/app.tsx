export function App() {
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-2 bg-[#151311] text-[#EDEAE5]">
      <h1 className="text-2xl font-semibold">Offtab</h1>
      <p className="text-sm text-[#A8A096]">Running on {window.offtab.platform}</p>
    </main>
  );
}
