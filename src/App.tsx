import React from 'react';

export default function App() {
  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="h-12 border-b border-slate-800 px-4 flex items-center justify-between">
        <span className="font-semibold tracking-tight">SVG Flow Studio</span>
      </header>
      <main className="flex-1 relative overflow-hidden" />
    </div>
  );
}
