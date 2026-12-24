"use client";
import { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const reg = mode === "register";
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { window.location.href = j.destination ?? (j.sa ? "/admin" : "/dashboard"); return; }
    setErr(j.error ?? "Something went wrong"); setBusy(false);
  }
  const f = "w-full rounded-xl border border-cream-200 bg-cream-50 px-4 py-2.5 text-sm outline-none focus:border-terracotta-400";
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-cream-50 to-cream-200 p-5">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-8">
        <Link href="/"><Logo /></Link>
        <h1 className="font-display text-2xl font-bold">{reg ? "Start your 14-day free trial" : "Welcome back"}</h1>
        {reg && <><input name="restaurantName" placeholder="Restaurant name" required className={f} /><input name="name" placeholder="Your name" required className={f} /></>}
        <input name="email" type="email" placeholder="Email" required className={f} />
        <input name="password" type="password" placeholder={reg ? "Password (10+ characters)" : "Password"} required minLength={reg ? 10 : 1} className={f} />
        {err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? "Please wait…" : reg ? "Create account" : "Log in"}</button>
        <p className="text-center text-sm text-ink-500">{reg ? <>Have an account? <Link href="/login" className="text-terracotta-600">Log in</Link></> : <>New here? <Link href="/register" className="text-terracotta-600">Start free trial</Link></>}</p>
      </form>
    </main>
  );
}
