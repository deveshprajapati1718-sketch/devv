"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-display text-2xl font-bold">Something went wrong</h1><p className="my-2 text-ink-500">Please try again. If it keeps happening, contact support.</p><button className="btn-primary" onClick={reset}>Try again</button></div></main>);
}
