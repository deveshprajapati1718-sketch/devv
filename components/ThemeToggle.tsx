"use client";
import { useEffect, useState } from "react";
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => { const saved = localStorage.getItem("restaurantos-theme"); const enabled = saved === "dark"; setDark(enabled); document.documentElement.classList.toggle("dark", enabled); }, []);
  function toggle() { const next = !dark; setDark(next); document.documentElement.classList.toggle("dark", next); localStorage.setItem("restaurantos-theme", next ? "dark" : "light"); }
  return <button type="button" onClick={toggle} className="fixed bottom-4 right-4 z-50 rounded-full border border-cream-200 bg-white px-4 py-2 text-sm font-semibold text-ink-700 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">{dark ? "☀ Light mode" : "☾ Dark mode"}</button>;
}
