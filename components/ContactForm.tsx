"use client";
import { useState } from "react";
import { send, input } from "@/lib/client";
export default function ContactForm() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle"); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setState("busy"); setErr("");
    const r = await send("/api/contact", "POST", Object.fromEntries(new FormData(e.currentTarget)));
    if (r.ok) setState("done"); else { setErr(r.data.error ?? "Something went wrong"); setState("idle"); }
  }
  if (state === "done") return <div className="card text-center"><b>Thank you!</b><p className="text-sm text-ink-700">Your enquiry has been saved. Our team can follow up using the contact details you provided.</p></div>;
  return (
    <form onSubmit={submit} className="card space-y-3">
      <div className="grid gap-3 sm:grid-cols-2"><input name="name" required placeholder="Your name" className={input} /><input name="email" type="email" required placeholder="Email" className={input} /></div>
      <input name="phone" type="tel" required minLength={10} maxLength={20} placeholder="Phone / WhatsApp number" className={`${input} w-full`} />
      <input name="restaurant" placeholder="Restaurant name (optional)" className={`${input} w-full`} />
      <textarea name="message" required minLength={5} rows={4} placeholder="Tell us about your restaurant, or ask for a demo" className={`${input} w-full`} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <button disabled={state === "busy"} className="btn-primary w-full">{state === "busy" ? "Sending…" : "Request a demo"}</button>
    </form>);
}
